/**
 * Scores every photo in the project folder and saves check pictures to
 * test-output/. Run with: npm run scoring-test
 */
import { mkdirSync, readdirSync } from "node:fs";
import { cv, type Mat } from "../src/scoring/opencv.ts";
import { AIR_PISTOL_10M, type TargetType } from "../src/scoring/targets.ts";
import { analysePhoto, type Analysis } from "../src/scoring/analyse.ts";
import { scoreShot } from "../src/scoring/score.ts";
import { readPhoto, savePicture } from "./pictures.ts";

const OUTPUT = "test-output";
const target = AIR_PISTOL_10M;
mkdirSync(OUTPUT, { recursive: true });

const photos = readdirSync(".").filter((name) => /\.jpe?g$/i.test(name));
photos.forEach((name, i) => {
  const analysis = analysePhoto(readPhoto(name), target);
  const { straight, holes, mask } = analysis;

  console.log(`\nPhoto ${i + 1}: ${name}`);
  console.log(
    `ring fit ${straight.ringErrorMm.toFixed(2)} mm, turned ${straight.rotationDegrees.toFixed(1)} degrees`,
  );
  const scores = holes.map((hole) => scoreShot(hole, target));
  console.table(
    holes.map((hole, n) => ({
      shot: n + 1,
      "x mm": hole.x.toFixed(1),
      "y mm": hole.y.toFixed(1),
      ring: scores[n].ring,
      decimal: scores[n].decimal.toFixed(1),
      "to line mm": scores[n].distanceToLineMm.toFixed(2),
      overlapping: hole.overlapping,
    })),
  );
  const total = scores.reduce((sum, score) => sum + score.ring, 0);
  console.log(`${holes.length} holes found, ${total} rings`);

  savePicture(straight.image, `${OUTPUT}/${i + 1}-a-straight.jpg`);
  savePicture(mask, `${OUTPUT}/${i + 1}-b-mask.jpg`);
  savePicture(drawResult(analysis, target), `${OUTPUT}/${i + 1}-c-result.jpg`);
});

/** Green: ideal rings. Blue: a 4.5 mm circle on each hole, with its score. */
function drawResult({ straight, holes }: Analysis, target: TargetType): Mat {
  const picture = straight.image.clone();
  const { pixelsPerMm } = straight;
  const middle = picture.cols / 2;
  const green = new cv.Scalar(0, 200, 0, 255);
  const blue = new cv.Scalar(0, 120, 255, 255);
  for (const diameter of Object.values(target.ringDiametersMm)) {
    const radius = Math.round((diameter / 2) * pixelsPerMm);
    cv.circle(picture, new cv.Point(middle, middle), radius, green, 1);
  }
  holes.forEach((hole, n) => {
    const x = Math.round(middle + hole.x * pixelsPerMm);
    const y = Math.round(middle - hole.y * pixelsPerMm);
    const radius = Math.round((target.calibreMm / 2) * pixelsPerMm);
    cv.circle(picture, new cv.Point(x, y), radius, blue, 2);
    const label = `#${n + 1}: ${scoreShot(hole, target).decimal.toFixed(1)}`;
    cv.putText(picture, label, new cv.Point(x + 22, y - 8), cv.FONT_HERSHEY_SIMPLEX, 0.65, blue, 2);
  });
  return picture;
}
