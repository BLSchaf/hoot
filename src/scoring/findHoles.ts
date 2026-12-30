import { cv, type Mat } from "./opencv.ts";
import type { TargetType } from "./targets.ts";
import type { Shot } from "./score.ts";
import type { StraightTarget } from "./straighten.ts";

export interface FoundHole extends Shot {
  /** True if this hole was separated from a larger, merged hole. */
  overlapping: boolean;
}

export interface HoleSearch {
  holes: FoundHole[];
  /** Black and white picture: white = "does not look like the target". */
  mask: Mat;
}

/** Colour difference to the paper from which a pixel can belong to a hole. */
const MIN_COLOUR_DIFFERENCE = 14;
/** Ring lines and numbers are thinner than this, holes are thicker. */
const THICKEST_PRINT_MM = 1.6;
/** On large targets the lines are thin, but never thinner than some pixels. */
const THICKEST_PRINT_MIN_PX = 8;
/** The paper springs back, so holes look smaller than the pellet. */
const VISIBLE_HOLE_SHARE = 0.9;

export function findHoles(straight: StraightTarget, target: TargetType): HoleSearch {
  const mask = markForeignPixels(straight, target);
  const visibleDiameter = target.calibreMm * VISIBLE_HOLE_SHARE;
  const visibleArea = (Math.PI * visibleDiameter ** 2) / 4;
  const outermostCentre = target.ringDiametersMm[1] / 2 + target.calibreMm / 2;

  const holes: FoundHole[] = [];
  for (const spot of findSpots(mask, straight)) {
    const isTooSmall = spot.points.length / straight.pixelsPerMm ** 2 < visibleArea * 0.45;
    if (isTooSmall) continue;
    // On big targets the numbers are as big as holes, so size cannot tell them
    // apart. A rare hole exactly on such a number has to be added by hand.
    const canBeNumber = hasBigNumbers(target) || spot.widthMm < target.calibreMm * 0.8;
    const isPrintedNumber = canBeNumber && isAtPrintedNumber(average(spot.points), target);
    if (isPrintedNumber) continue;
    const isMerged = spot.lengthMm > target.calibreMm * 1.4;
    const centres = isMerged ? splitInTwo(spot.points) : [average(spot.points)];
    for (const centre of centres) {
      if (Math.hypot(centre.x, centre.y) > outermostCentre) continue;
      // Pictures count y downwards, shots count y upwards.
      holes.push({ x: centre.x, y: -centre.y, overlapping: isMerged });
    }
  }
  return { holes, mask };
}

function hasBigNumbers(target: TargetType): boolean {
  const ringStep = (target.ringDiametersMm[1] - target.ringDiametersMm[2]) / 2;
  return ringStep > target.calibreMm * 3;
}

/** The numbers stand in a cross, in the middle between two ring lines. */
function isAtPrintedNumber(position: { x: number; y: number }, target: TargetType): boolean {
  const ringStep = (target.ringDiametersMm[1] - target.ringDiametersMm[2]) / 2;
  return target.numberedRings.some((ring) => {
    const radius = target.ringDiametersMm[ring] / 2 - ringStep / 2;
    return [[radius, 0], [-radius, 0], [0, radius], [0, -radius]].some(
      ([x, y]) => Math.hypot(position.x - x, position.y - y) < ringStep * 0.15,
    );
  });
}

/**
 * Compares every pixel with the colour that the paper has around it. This finds
 * holes of any colour, so the backing does not have to be red.
 */
function markForeignPixels(straight: StraightTarget, target: TargetType): Mat {
  const { image, sizePx, pixelsPerMm } = straight;
  const lab = new cv.Mat();
  cv.cvtColor(image, lab, cv.COLOR_RGBA2RGB);
  // In Lab colours, equal distances look about equally different to people.
  cv.cvtColor(lab, lab, cv.COLOR_RGB2Lab);
  const blackPx = (target.blackDiameterMm / 2) * pixelsPerMm;
  const scoringPx = (target.ringDiametersMm[1] / 2 + target.calibreMm) * pixelsPerMm;
  const centre = new cv.Point(sizePx / 2, sizePx / 2);

  const blackZone = cv.Mat.zeros(sizePx, sizePx, cv.CV_8U);
  cv.circle(blackZone, centre, blackPx, new cv.Scalar(255), -1);
  const paperZone = cv.Mat.zeros(sizePx, sizePx, cv.CV_8U);
  cv.circle(paperZone, centre, scoringPx, new cv.Scalar(255), -1);
  cv.circle(paperZone, centre, blackPx, new cv.Scalar(0), -1);

  // Black and paper have different colours, so each zone is checked on its own.
  const mask = cv.Mat.zeros(sizePx, sizePx, cv.CV_8U);
  for (const zone of [blackZone, paperZone]) {
    const windowPx = Math.round(target.calibreMm * 3.5 * pixelsPerMm);
    // Big holes can cover much of a small black circle and spoil the average
    // there. Black looks alike everywhere, so start with its typical colour.
    const start = zone === blackZone ? typicalColour(lab, zone) : null;
    const foreign = differsFromSurroundings(lab, zone, windowPx, start);
    cv.bitwise_or(mask, foreign, mask);
    foreign.delete();
    zone.delete();
  }
  lab.delete();

  fillEnclosedAreas(mask, target, pixelsPerMm);

  // "Opening" removes everything thin: ring lines, numbers, small tears.
  const brush = roundBrush(Math.max(THICKEST_PRINT_MM * pixelsPerMm, THICKEST_PRINT_MIN_PX));
  cv.morphologyEx(mask, mask, cv.MORPH_OPEN, brush);
  brush.delete();
  return mask;
}

/**
 * A hole with grey or black behind it can have nearly the colour of the target.
 * Its torn edge is still visible, so fill what such an edge encloses.
 *
 * The printed inner ten circle also encloses an area, about as big as a hole.
 * Areas completely inside it are therefore not filled. The price: a hole in the
 * exact centre with black behind it can be missed.
 */
function fillEnclosedAreas(mask: Mat, target: TargetType, pixelsPerMm: number): void {
  const largestAreaPx = (Math.PI * (target.calibreMm * pixelsPerMm) ** 2) / 4;
  const inverted = new cv.Mat();
  const labels = new cv.Mat();
  const stats = new cv.Mat();
  const centroids = new cv.Mat();
  cv.bitwise_not(mask, inverted);
  const count = cv.connectedComponentsWithStats(inverted, labels, stats, centroids, 4);

  const toleranceMm = 0.4;
  const innerTenPx = (target.printedInnerTenMm / 2 + toleranceMm) * pixelsPerMm;
  const reachesOutsideInnerTen = new Array<boolean>(count).fill(false);
  const { cols, rows } = mask;
  labels.data32S.forEach((label: number, i: number) => {
    const x = (i % cols) - cols / 2;
    const y = Math.floor(i / cols) - rows / 2;
    if (Math.hypot(x, y) > innerTenPx) reachesOutsideInnerTen[label] = true;
  });
  // Label 0 is the mask itself, all other labels are areas between the spots.
  const fill = reachesOutsideInnerTen.map(
    (reaches, label) => reaches && label > 0 && stats.intAt(label, cv.CC_STAT_AREA) < largestAreaPx,
  );
  const maskPixels = mask.data;
  labels.data32S.forEach((label: number, i: number) => {
    if (fill[label]) maskPixels[i] = 255;
  });
  for (const mat of [inverted, labels, stats, centroids]) mat.delete();
}

function differsFromSurroundings(
  lab: Mat, zone: Mat, windowPx: number, start: number[] | null,
): Mat {
  const pixels = new Uint8Array(lab.data); // our own copy
  const inZone = new Uint8Array(zone.data);
  const foreign = cv.Mat.zeros(zone.rows, zone.cols, cv.CV_8U);

  // The first round's average still contains the holes themselves. The later
  // rounds leave them out and are more exact.
  for (let round = 0; round < 3; round++) {
    const usable = new Uint8Array(inZone);
    (foreign.data as Uint8Array).forEach((isForeign, i) => {
      if (isForeign) usable[i] = 0;
    });
    const surroundings =
      round === 0 && start
        ? Float32Array.from(pixels, (_, i) => start[i % 3])
        : averageColourAround(pixels, usable, zone.rows, windowPx);
    const marked = foreign.data;

    for (let i = 0; i < inZone.length; i++) {
      if (!inZone[i]) continue;
      const difference = Math.hypot(
        pixels[i * 3] - surroundings[i * 3],
        pixels[i * 3 + 1] - surroundings[i * 3 + 1],
        pixels[i * 3 + 2] - surroundings[i * 3 + 2],
      );
      marked[i] = difference > MIN_COLOUR_DIFFERENCE ? 255 : 0;
    }
  }
  return foreign;
}

/** The median colour: half of the pixels are lighter, half are darker. */
function typicalColour(lab: Mat, zone: Mat): number[] {
  const pixels = lab.data as Uint8Array;
  const inZone = zone.data as Uint8Array;
  return [0, 1, 2].map((channel) => {
    const values: number[] = [];
    for (let i = 0; i < inZone.length; i += 7) if (inZone[i]) values.push(pixels[i * 3 + channel]);
    return values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
  });
}

/** Average Lab colour within a few mm, counting only the usable pixels. */
function averageColourAround(
  lab: Uint8Array, usable: Uint8Array, sizePx: number, windowPx: number,
): Float32Array {
  const sums = new cv.Mat(sizePx, sizePx, cv.CV_32FC3);
  const counts = new cv.Mat(sizePx, sizePx, cv.CV_32F);
  // Every ".data32F" is a slow call into OpenCV, so ask only once per picture.
  let sumValues = sums.data32F;
  let countValues = counts.data32F;
  for (let i = 0; i < usable.length; i++) {
    const use = usable[i] ? 1 : 0;
    countValues[i] = use;
    for (let c = 0; c < 3; c++) sumValues[i * 3 + c] = use * lab[i * 3 + c];
  }
  const window = new cv.Size(windowPx, windowPx);
  cv.blur(sums, sums, window);
  cv.blur(counts, counts, window);
  // OpenCV may have moved its memory while blurring, so ask again.
  sumValues = sums.data32F;
  countValues = counts.data32F;
  const result = new Float32Array(lab.length);
  for (let i = 0; i < usable.length; i++) {
    const count = Math.max(countValues[i], 1e-4);
    for (let c = 0; c < 3; c++) result[i * 3 + c] = sumValues[i * 3 + c] / count;
  }
  sums.delete();
  counts.delete();
  return result;
}

function roundBrush(diameterPx: number): Mat {
  const size = Math.max(3, Math.round(diameterPx));
  return cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(size, size));
}

interface Spot {
  /** All pixels of the spot, in mm from the target centre. */
  points: { x: number; y: number }[];
  /** Extent in the longest and in the shortest direction. */
  lengthMm: number;
  widthMm: number;
}

function findSpots(mask: Mat, { sizePx, pixelsPerMm }: StraightTarget): Spot[] {
  const labels = new cv.Mat();
  const count = cv.connectedComponents(mask, labels);
  const spots: Spot[] = Array.from({ length: count - 1 }, () => ({ points: [], lengthMm: 0, widthMm: 0 }));
  labels.data32S.forEach((label: number, i: number) => {
    if (label === 0) return; // 0 = target, not a spot
    spots[label - 1].points.push({
      x: ((i % sizePx) - sizePx / 2) / pixelsPerMm,
      y: (Math.floor(i / sizePx) - sizePx / 2) / pixelsPerMm,
    });
  });
  labels.delete();
  for (const spot of spots) Object.assign(spot, measureExtent(spot.points));
  return spots;
}

function measureExtent(points: { x: number; y: number }[]) {
  let lengthMm = 0;
  let widthMm = Infinity;
  for (let degrees = 0; degrees < 180; degrees += 10) {
    const c = Math.cos((degrees * Math.PI) / 180);
    const s = Math.sin((degrees * Math.PI) / 180);
    let min = Infinity;
    let max = -Infinity;
    for (const p of points) {
      const along = p.x * c + p.y * s;
      min = Math.min(min, along);
      max = Math.max(max, along);
    }
    lengthMm = Math.max(lengthMm, max - min);
    widthMm = Math.min(widthMm, max - min);
  }
  return { lengthMm, widthMm };
}

function average(points: { x: number; y: number }[]) {
  const sum = points.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

/**
 * Splits a merged spot into two holes: start with the two points furthest
 * apart, give every pixel to the nearer one, move both to the middle of their
 * pixels, and repeat until they settle ("k-means").
 */
function splitInTwo(points: { x: number; y: number }[]) {
  const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.hypot(a.x - b.x, a.y - b.y);
  const furthestFrom = (from: { x: number; y: number }) =>
    points.reduce((best, p) => (distance(p, from) > distance(best, from) ? p : best));

  let first = furthestFrom(points[0]);
  let second = furthestFrom(first);
  for (let round = 0; round < 10; round++) {
    const nearFirst = points.filter((p) => distance(p, first) <= distance(p, second));
    const nearSecond = points.filter((p) => distance(p, first) > distance(p, second));
    first = average(nearFirst);
    second = average(nearSecond);
  }
  return [first, second];
}
