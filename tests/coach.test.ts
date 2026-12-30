import test from "node:test";
import assert from "node:assert/strict";
import { investigate, type Pattern } from "../src/coach/detect.ts";
import { compareCalls, compareFocus } from "../src/coach/progress.ts";
import { caseFor, EXERCISE_IDS, exampleShots, PATTERNS } from "../src/coach/knowledge.ts";
import type { Target, TrainingWithTargets } from "../src/data/types.ts";
import type { Shot } from "../src/scoring/score.ts";
import { AIR_PISTOL_10M, AIR_RIFLE_10M, TARGET_TYPES } from "../src/scoring/targets.ts";

/** Always the same random numbers, so that the test never fails by chance. */
function randomSource(seed: number) {
  const uniform = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return (seed + 0.5) / 4294967296;
  };
  return () => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
}

function group(random: () => number, n: number, at: [number, number], sx = 12, sy = 12): Shot[] {
  return Array.from({ length: n }, () => ({ x: at[0] + random() * sx, y: at[1] + random() * sy }));
}

const target = (shots: Shot[], calls?: Shot[]): Target =>
  ({ id: "", trainingId: "", createdAt: 0, shots, misses: 0, serialNumber: "", photo: null, calls });
const training = (shots: Shot[], focus?: string): TrainingWithTargets =>
  ({ id: "", date: "2026-12-30", targetTypeId: "air-pistol-10m", gunId: null, notes: "", createdAt: 0, focus, targets: [target(shots)] });

test("round, centred groups rarely look like a lead", () => {
  const random = randomSource(1);
  let offsets = 0, shapes = 0;
  const runs = 2000;
  for (let i = 0; i < runs; i++) {
    const found = investigate([group(random, 20, [0, 0]), group(random, 20, [0, 0])], AIR_PISTOL_10M)
      .filter((f) => f.pattern !== "spread");
    if (found.some((f) => f.direction)) offsets++;
    if (found.some((f) => !f.direction)) shapes++;
  }
  assert.ok(offsets / runs < 0.03, `offsets ${offsets}`);
  assert.ok(shapes / runs < 0.03, `shapes ${shapes}`);
});

test("finds direction and shape", () => {
  const random = randomSource(2);
  const patternOf = (at: [number, number], sx = 12, sy = 12) =>
    investigate([1, 2, 3].map(() => group(random, 30, at, sx, sy)), AIR_PISTOL_10M)[0];
  assert.equal(patternOf([14, 0]).pattern, "right");
  assert.equal(patternOf([-10, -10]).pattern, "lowLeft");
  assert.equal(patternOf([0, 0], 8, 20).pattern, "vertical");
  assert.equal(patternOf([0, 0], 20, 8).pattern, "horizontal");
  assert.equal(patternOf([20, 10], 4, 4).pattern, "tightOff");
  assert.equal(patternOf([24, 0]).pattern, "right"); // far off, but not tight
  assert.equal(patternOf([0, 0]).pattern, "spread");
  assert.ok(patternOf([14, 0]).isConfirmed);
});

test("one training is only a first lead, few shots are none", () => {
  const random = randomSource(3);
  assert.equal(investigate([group(random, 14, [20, 0])], AIR_PISTOL_10M).length, 0);
  assert.equal(investigate([group(random, 30, [14, 0])], AIR_PISTOL_10M)[0].isConfirmed, false);
});

test("two round groups in different places are not one long group", () => {
  const random = randomSource(4);
  const found = investigate([group(random, 30, [-15, 0], 5, 5), group(random, 30, [15, 0], 5, 5)], AIR_PISTOL_10M);
  assert.ok(found.every((f) => f.pattern !== "horizontal"));
});

test("the example pictures show what they are named after", () => {
  for (const type of TARGET_TYPES) {
    for (const pattern of PATTERNS) {
      const shots = exampleShots(pattern, type);
      // The same picture three times, because ten shots are too few.
      const found: Pattern | undefined = investigate([shots, shots, shots], type)[0]?.pattern;
      assert.equal(found, pattern, `${type.id} ${pattern}`);
    }
  }
});

test("left-handed shooters get the mirrored causes, rifles their own", () => {
  assert.ok(caseFor("right", AIR_PISTOL_10M, "right").causes.includes("thumb"));
  assert.ok(caseFor("left", AIR_PISTOL_10M, "left").causes.includes("thumb"));
  assert.ok(!caseFor("right", AIR_RIFLE_10M, "right").causes.includes("thumb"));
  assert.ok(EXERCISE_IDS.length >= 8);
});

test("a focus is judged only with enough trainings and a clear change", () => {
  const random = randomSource(5);
  const before = [1, 2, 3].map(() => training(group(random, 30, [15, 0])));
  const after = [1, 2, 3].map(() => training(group(random, 30, [0, 0]), "coin"));
  const report = compareFocus([...before, ...after], "coin", AIR_PISTOL_10M);
  assert.ok(report.isReady);
  assert.equal(report.offset.verdict, "better");
  assert.equal(report.spread.verdict, "unclear");
  assert.equal(compareFocus([before[0], after[0]], "coin", AIR_PISTOL_10M).isReady, false);
});

test("called shots: surprise, expected or fine", () => {
  const random = randomSource(6);
  const verdict = (hits: [number, number], calls: [number, number], n = 30) =>
    compareCalls([target(group(random, n, hits, 8, 8), group(random, n, calls, 8, 8))], AIR_PISTOL_10M)?.verdict;
  assert.equal(verdict([15, 0], [0, 0]), "surprise");
  assert.equal(verdict([15, 0], [15, 0]), "expected");
  assert.equal(verdict([0, 0], [0, 0]), "fine");
  assert.equal(verdict([15, 0], [0, 0], 5), "tooFew");
  assert.equal(compareCalls([target([{ x: 0, y: 0 }])], AIR_PISTOL_10M), null);
  assert.equal(compareCalls([target([{ x: 0, y: 0 }], [])], AIR_PISTOL_10M), null);
});
