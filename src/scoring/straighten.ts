import { cv, type Mat } from "./opencv.ts";
import type { TargetType } from "./targets.ts";
import { pictureWidthMm } from "./size.ts";
import {
  applyHomography, fitCircles, multiply, radiusError, rotation,
  type CirclePoint, type Homography,
} from "./homography.ts";

/** The straightened picture is a square with the target centre in the middle. */
export const PICTURE_SIZE_PX = 1340;

/** Share of the ring lines that must be found. Real targets reach 97 %, the wrong discipline 58 %. */
const MIN_RING_MATCH = 0.75;
const DIRECTIONS = 180;

export interface StraightTarget {
  image: Mat;
  sizePx: number;
  pixelsPerMm: number;
  /** Converts photo pixels to mm. Here y points down, as in every picture. */
  photoToMm: Homography;
  /** How much of the ring lines was found where it should be (0 to 1). */
  ringMatch: number;
  /** Typical distance between the found ring lines and where they should be. */
  ringErrorMm: number;
  rotationDegrees: number;
}

export function straightenTarget(photo: Mat, target: TargetType): StraightTarget {
  const sizePx = PICTURE_SIZE_PX;
  const pixelsPerMm = sizePx / pictureWidthMm(target);
  const outermostRadius = target.ringDiametersMm[1] / 2;
  const ringStep = (target.ringDiametersMm[1] - target.ringDiametersMm[2]) / 2;

  // 1. Rough: the black circle appears as an ellipse. Make it round again.
  let photoToMm = homographyFromBlackCircle(photo, target);

  // 2. Exact: measure the ring lines and correct. Start near the black circle,
  //    where the rough result is good, and work outwards ring by ring.
  let points: CirclePoint[] = [];
  const improve = (upToRadius: number, searchMm: number) => {
    const image = warp(photo, photoToMm, sizePx, pixelsPerMm);
    points = findRingPoints(image, sizePx, pixelsPerMm, target, upToRadius, searchMm);
    image.delete();
    if (points.length < 40) throw new Error("Could not find the ring lines of the target.");
    const correction = fitCircles(points);
    photoToMm = multiply(correction, photoToMm);
    points = points.map((p) => ({ ...p, ...applyHomography(correction, p) }));
  };
  const blackRadius = target.blackDiameterMm / 2;
  for (let radius = blackRadius + ringStep; radius < outermostRadius; radius += ringStep) {
    improve(radius + 0.01, ringStep * 0.31);
  }
  improve(outermostRadius, ringStep * 0.31);
  improve(outermostRadius, ringStep * 0.125);
  improve(outermostRadius, ringStep * 0.125);

  const ringMatch = shareOnRings(points, target, ringStep);
  if (ringMatch < MIN_RING_MATCH) throw new Error("The rings do not match this discipline.");

  // 3. Rotation: circles do not tell us where "up" is, the printed numbers do.
  const unrotated = warp(photo, photoToMm, sizePx, pixelsPerMm);
  const angle = findRotation(unrotated, sizePx, pixelsPerMm, target);
  unrotated.delete();
  photoToMm = multiply(rotation(-angle), photoToMm);

  const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const errors = points.map((p) => Math.abs(radiusError(identity, p))).sort((a, b) => a - b);
  return {
    image: warp(photo, photoToMm, sizePx, pixelsPerMm),
    sizePx,
    pixelsPerMm,
    photoToMm,
    ringMatch,
    ringErrorMm: errors[Math.floor(errors.length / 2)],
    rotationDegrees: (angle * 180) / Math.PI,
  };
}

function homographyFromBlackCircle(photo: Mat, target: TargetType): Homography {
  const ellipse = findBlackCircle(photo);
  const radius = target.blackDiameterMm / 2;
  const angle = (ellipse.angle * Math.PI) / 180;
  const scaleX = radius / (ellipse.size.width / 2);
  const scaleY = radius / (ellipse.size.height / 2);

  const moveToCentre = [1, 0, -ellipse.center.x, 0, 1, -ellipse.center.y, 0, 0, 1];
  const stretch = [scaleX, 0, 0, 0, scaleY, 0, 0, 0, 1];
  // Turn the ellipse upright, stretch it to a circle, turn it back.
  return multiply(rotation(angle), multiply(stretch, multiply(rotation(-angle), moveToCentre)));
}

/** Looks for the dark shape that is closest to a perfect ellipse. */
function findBlackCircle(photo: Mat) {
  const gray = new cv.Mat();
  const dark = new cv.Mat();
  cv.cvtColor(photo, gray, cv.COLOR_RGBA2GRAY);
  const minimumArea = photo.cols * photo.rows * 0.005;

  let best: { fit: number; ellipse: ReturnType<typeof cv.fitEllipse> } | null = null;
  // The light is different in every photo, so try several brightness limits.
  for (let limit = 40; limit <= 140; limit += 10) {
    cv.threshold(gray, dark, limit, 255, cv.THRESH_BINARY_INV);
    const contours = new cv.MatVector();
    const hierarchy = new cv.Mat();
    cv.findContours(dark, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_NONE);
    for (let i = 0; i < contours.size(); i++) {
      const contour = contours.get(i);
      const area = cv.contourArea(contour);
      if (area > minimumArea) {
        const ellipse = cv.fitEllipse(contour);
        const { width, height } = ellipse.size;
        const ellipseArea = (Math.PI * width * height) / 4;
        const notTooFlat = Math.min(width, height) / Math.max(width, height) > 0.6;
        const fit = 1 - Math.abs(1 - area / ellipseArea);
        const better = !best || fit > best.fit;
        if (notTooFlat && fit > 0.95 && better && isDarkOnLight(gray, ellipse)) {
          best = { fit, ellipse };
        }
      }
      contour.delete();
    }
    contours.delete();
    hierarchy.delete();
  }
  gray.delete();
  dark.delete();
  if (!best) throw new Error("Could not find the black circle of the target.");
  return best.ellipse;
}

/**
 * Ring lines are ellipses as well. Only the black circle is dark just inside
 * its edge and light just outside.
 */
function isDarkOnLight(gray: Mat, ellipse: ReturnType<typeof cv.fitEllipse>): boolean {
  const pixels = gray.data as Uint8Array;
  const turn = (ellipse.angle * Math.PI) / 180;
  const brightnessAt = (angle: number, share: number) => {
    const along = Math.cos(angle) * (ellipse.size.width / 2) * share;
    const across = Math.sin(angle) * (ellipse.size.height / 2) * share;
    const x = Math.round(ellipse.center.x + along * Math.cos(turn) - across * Math.sin(turn));
    const y = Math.round(ellipse.center.y + along * Math.sin(turn) + across * Math.cos(turn));
    const outside = x < 0 || y < 0 || x >= gray.cols || y >= gray.rows;
    return outside ? 0 : pixels[y * gray.cols + x];
  };
  const directions = 72;
  let matches = 0;
  for (let i = 0; i < directions; i++) {
    const angle = (i / directions) * 2 * Math.PI;
    if (brightnessAt(angle, 1.06) - brightnessAt(angle, 0.94) > 30) matches++;
  }
  return matches > directions * 0.75;
}

/** Redraws the photo as if it had been taken from exactly above. */
function warp(photo: Mat, photoToMm: Homography, sizePx: number, pixelsPerMm: number): Mat {
  const mmToPicture = [pixelsPerMm, 0, sizePx / 2, 0, pixelsPerMm, sizePx / 2, 0, 0, 1];
  const matrix = cv.matFromArray(3, 3, cv.CV_64F, multiply(mmToPicture, photoToMm));
  const result = new cv.Mat();
  cv.warpPerspective(photo, result, matrix, new cv.Size(sizePx, sizePx), cv.INTER_CUBIC);
  matrix.delete();
  return result;
}

function shareOnRings(points: CirclePoint[], target: TargetType, ringStep: number): number {
  const onLine = points.filter((p) => Math.abs(Math.hypot(p.x, p.y) - p.radius) < ringStep * 0.06);
  return onLine.length / (DIRECTIONS * printedCircles(target).length);
}

/** A printed circle, and how it looks when you cross it from inside to outside. */
interface PrintedCircle {
  radius: number;
  kind: "white line" | "black line" | "black to paper";
}

function printedCircles(target: TargetType): PrintedCircle[] {
  const blackRadius = target.blackDiameterMm / 2;
  const circles: PrintedCircle[] = [{ radius: blackRadius, kind: "black to paper" }];
  for (const [ring, diameter] of Object.entries(target.ringDiametersMm)) {
    const radius = diameter / 2;
    // The 10 is too small to help. A ring on the edge of the black has no line.
    if (Number(ring) === 10 || Math.abs(radius - blackRadius) < 0.01) continue;
    circles.push({ radius, kind: radius < blackRadius ? "white line" : "black line" });
  }
  return circles;
}

/** Walks outwards in many directions and notes where the ring lines are. */
function findRingPoints(
  image: Mat, sizePx: number, pixelsPerMm: number, target: TargetType,
  upToRadius: number, searchMm: number,
): CirclePoint[] {
  const brightness = brightnessReader(image, sizePx, pixelsPerMm);
  const circles = printedCircles(target).filter((circle) => circle.radius <= upToRadius);
  const points: CirclePoint[] = [];
  const onePixel = 1 / pixelsPerMm;

  for (let i = 0; i < DIRECTIONS; i++) {
    const angle = (i / DIRECTIONS) * 2 * Math.PI;
    const at = (r: number) => brightness(r * Math.cos(angle), r * Math.sin(angle));

    for (const { radius, kind } of circles) {
      /** How strongly this position looks like the line we expect. */
      const lineStrength = (r: number) => {
        if (kind === "black to paper") return at(r + 3 * onePixel) - at(r - 3 * onePixel);
        const beside = (at(r - 6 * onePixel) + at(r + 6 * onePixel)) / 2;
        return kind === "white line" ? at(r) - beside : beside - at(r);
      };

      let bestR = radius;
      let bestStrength = 0;
      for (let r = radius - searchMm; r <= radius + searchMm; r += onePixel * 0.8) {
        const strength = lineStrength(r);
        if (strength > bestStrength) [bestStrength, bestR] = [strength, r];
      }
      if (bestStrength > 12) {
        points.push({ x: bestR * Math.cos(angle), y: bestR * Math.sin(angle), radius });
      }
    }
  }
  return points;
}

/**
 * The numbers are printed in a cross: up, down, left and right. Turn a virtual
 * cross over the picture and take the angle where it covers the most print.
 * This assumes the photo is roughly upright (less than 40 degrees off).
 */
function findRotation(
  image: Mat, sizePx: number, pixelsPerMm: number, target: TargetType,
): number {
  const brightness = brightnessReader(image, sizePx, pixelsPerMm);
  // Bigger targets have bigger numbers.
  const ringStep = (target.ringDiametersMm[1] - target.ringDiametersMm[2]) / 2;
  const halfHeight = ringStep * 0.15;
  const halfWidth = ringStep * 0.1;
  const isPaperRing = (ring: number) => target.ringDiametersMm[ring] > target.blackDiameterMm;
  const numberRadii = target.numberedRings.filter(isPaperRing).map(
    (ring) => (target.ringDiametersMm[ring] + target.ringDiametersMm[ring + 1]) / 4,
  );

  const printAt = (angle: number) => {
    let total = 0;
    for (const radius of numberRadii) {
      for (let quarter = 0; quarter < 4; quarter++) {
        const a = angle + (quarter * Math.PI) / 2;
        const x = radius * Math.cos(a);
        const y = radius * Math.sin(a);
        // Contrast inside a number-sized window. Limited, so that a hole
        // cannot count for more than a number.
        let darkest = 255;
        let sum = 0;
        let count = 0;
        for (let dy = -halfHeight; dy <= halfHeight; dy += halfHeight / 4) {
          for (let dx = -halfWidth; dx <= halfWidth; dx += halfWidth / 4) {
            const value = brightness(x + dx, y + dy);
            darkest = Math.min(darkest, value);
            sum += value;
            count++;
          }
        }
        total += Math.min(sum / count - darkest, 60);
      }
    }
    return total;
  };

  const angles: number[] = [];
  for (let degrees = -40; degrees <= 40; degrees += 0.25) angles.push((degrees * Math.PI) / 180);
  const strengths = angles.map(printAt);
  const strongest = Math.max(...strengths);
  // Several neighbouring angles cover the numbers: use the middle of them.
  const good = angles.filter((_, i) => strengths[i] > strongest * 0.9);
  return good.reduce((sum, a) => sum + a, 0) / good.length;
}

/** Returns a function that gives the brightness (0-255) at a position in mm. */
function brightnessReader(image: Mat, sizePx: number, pixelsPerMm: number) {
  const gray = new cv.Mat();
  cv.cvtColor(image, gray, cv.COLOR_RGBA2GRAY);
  cv.GaussianBlur(gray, gray, new cv.Size(3, 3), 0);
  const data = new Uint8Array(gray.data);
  gray.delete();
  return (xMm: number, yMm: number) => {
    const x = Math.round(xMm * pixelsPerMm + sizePx / 2);
    const y = Math.round(yMm * pixelsPerMm + sizePx / 2);
    return x < 0 || y < 0 || x >= sizePx || y >= sizePx ? 0 : data[y * sizePx + x];
  };
}
