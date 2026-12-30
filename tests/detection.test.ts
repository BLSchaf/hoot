/**
 * Draws targets with holes at known positions, "photographs" them at an angle
 * and checks that the scoring finds the holes again.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { cv, type Mat } from "../src/scoring/opencv.ts";
import { analysePhoto } from "../src/scoring/analyse.ts";
import { TARGET_TYPES, type TargetType } from "../src/scoring/targets.ts";

const PAPER_PX = 2000;
const paperWidthMm = (target: TargetType) => target.ringDiametersMm[1] * 1.12;

function drawPaper(target: TargetType, shots: { x: number; y: number }[]): Mat {
  const scale = PAPER_PX / paperWidthMm(target);
  const paper = new cv.Mat(PAPER_PX, PAPER_PX, cv.CV_8UC4, new cv.Scalar(222, 205, 175, 255));
  const middle = new cv.Point(PAPER_PX / 2, PAPER_PX / 2);
  const black = new cv.Scalar(30, 28, 28, 255);
  const white = new cv.Scalar(225, 220, 210, 255);
  const line = Math.max(2, Math.round(0.15 * scale));
  cv.circle(paper, middle, (target.blackDiameterMm / 2) * scale, black, -1, cv.LINE_AA);

  const diameters = [...Object.values(target.ringDiametersMm), target.printedInnerTenMm];
  for (const diameter of diameters.filter((d) => d > 0)) {
    const colour = diameter <= target.blackDiameterMm ? white : black;
    cv.circle(paper, middle, Math.round((diameter / 2) * scale), colour, line, cv.LINE_AA);
  }
  for (const ring of target.numberedRings) {
    const next = target.ringDiametersMm[ring + 1];
    const radius = ((target.ringDiametersMm[ring] + next) / 4) * scale;
    const colour = radius * 2 < target.blackDiameterMm * scale ? white : black;
    const size = ((target.ringDiametersMm[ring] - next) / 2) * scale * 0.3;
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const x = middle.x + dx * radius - size * 0.4;
      const y = middle.y + dy * radius + size / 2;
      cv.putText(paper, String(ring), new cv.Point(x, y), cv.FONT_HERSHEY_SIMPLEX, size / 22, colour, 2, cv.LINE_AA);
    }
  }
  for (const shot of shots) {
    const at = new cv.Point(middle.x + shot.x * scale, middle.y - shot.y * scale);
    cv.circle(paper, at, (target.calibreMm / 2) * 0.95 * scale, new cv.Scalar(165, 25, 35, 255), -1, cv.LINE_AA);
  }
  return paper;
}

/** Tilts and turns the paper and puts it on a dark table. */
function photograph(paper: Mat): Mat {
  const corners = [0, 0, PAPER_PX, 0, PAPER_PX, PAPER_PX, 0, PAPER_PX];
  const from = cv.matFromArray(4, 1, cv.CV_32FC2, corners);
  const to = cv.matFromArray(4, 1, cv.CV_32FC2, [230, 330, 1330, 400, 1400, 1580, 90, 1490]);
  const photo = new cv.Mat();
  const table = new cv.Scalar(45, 48, 60, 255);
  cv.warpPerspective(
    paper, photo, cv.getPerspectiveTransform(from, to), new cv.Size(1500, 2000),
    cv.INTER_AREA, cv.BORDER_CONSTANT, table,
  );
  cv.GaussianBlur(photo, photo, new cv.Size(3, 3), 0);
  return photo;
}

for (const target of TARGET_TYPES) {
  test(`finds every hole on a drawn target: ${target.name}`, () => {
    const outer = target.ringDiametersMm[1] / 2;
    const shots = [
      [0.12, 0.08], [-0.35, 0.3], [0.5, -0.45], [0.05, 0.75], [-0.62, -0.28], [0.3, 0.42],
    ].map(([x, y]) => ({ x: x * outer, y: y * outer }));

    const { holes } = analysePhoto(photograph(drawPaper(target, shots)), target);

    assert.equal(holes.length, shots.length);
    for (const shot of shots) {
      const error = Math.min(...holes.map((h) => Math.hypot(h.x - shot.x, h.y - shot.y)));
      // A quarter of a hole is accurate enough to start correcting by hand.
      assert.ok(error < target.calibreMm / 4, `off by ${error.toFixed(2)} mm`);
      console.log(`  ${target.shortName}: off by ${error.toFixed(2)} mm`);
    }
  });
}

test("refuses a target of another discipline", () => {
  const [airPistol, , , rifle100m] = TARGET_TYPES;
  const photo = photograph(drawPaper(airPistol, []));
  assert.throws(() => analysePhoto(photo, rifle100m), /do not match/);
});
