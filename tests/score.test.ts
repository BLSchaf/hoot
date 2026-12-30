import test from "node:test";
import assert from "node:assert/strict";
import { scoreShot } from "../src/scoring/score.ts";
import { AIR_PISTOL_10M } from "../src/scoring/targets.ts";

/** Shot at this distance (mm) from the centre. */
const at = (distance: number) => scoreShot({ x: distance, y: 0 }, AIR_PISTOL_10M);

test("a shot in the exact centre is 10.9 and an inner ten", () => {
  assert.equal(at(0).decimal, 10.9);
  assert.equal(at(0).innerTen, true);
});

test("a hole that just touches a line gets the higher ring", () => {
  // Ring 9 has a radius of 13.75 mm, the hole a radius of 2.25 mm.
  assert.equal(at(15.9).ring, 9);
  assert.equal(at(16.1).ring, 8);
});

test("the direction does not matter", () => {
  assert.deepEqual(scoreShot({ x: 0, y: -20 }, AIR_PISTOL_10M), at(20));
});

test("a shot outside all rings is 0", () => {
  assert.equal(at(80.1).ring, 0);
  assert.equal(at(80.1).decimal, 0);
});
