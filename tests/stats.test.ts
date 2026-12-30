import test from "node:test";
import assert from "node:assert/strict";
import { calculateStats, describeOffset } from "../src/stats/stats.ts";
import { applyFilter, monthlyActivity, periodRange, targetBuckets, toBuckets, trend, type Filter } from "../src/stats/filter.ts";
import { AIR_PISTOL_10M as TYPE } from "../src/scoring/targets.ts";
import type { TrainingWithTargets } from "../src/data/types.ts";

const near = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);

test("a miss lowers the average but does not move the group", () => {
  const stats = calculateStats([{ shots: [{ x: 4, y: 0 }, { x: 4, y: 2 }], misses: 2 }], TYPE);
  assert.equal(stats.shotCount, 4);
  assert.equal(stats.totalRings, 20);
  near(stats.averageRing, 5);
  assert.deepEqual(stats.centre, { x: 4, y: 1 });
  assert.equal(stats.ringCounts[0], 2);
});

test("a tight group in the wrong place loses points to aim only", () => {
  const shots = Array.from({ length: 5 }, () => ({ x: 20, y: 0 }));
  const stats = calculateStats([{ shots, misses: 0 }], TYPE);
  near(stats.averageDecimal, 8.5);
  near(stats.lostToAim, 2.4);
  near(stats.lostToSpread, 0);
});

test("a centred but wide group loses points to spread only", () => {
  const shots = [{ x: 20, y: 0 }, { x: -20, y: 0 }];
  const stats = calculateStats([{ shots, misses: 0 }], TYPE);
  near(stats.lostToAim, 0);
  near(stats.lostToSpread, 2.4);
  near(stats.extremeSpreadMm, 40);
  near(stats.meanRadiusMm, 20);
});

test("an empty target does not produce NaN", () => {
  const stats = calculateStats([{ shots: [], misses: 0 }], TYPE);
  for (const value of [stats.averageRing, stats.centre.x, stats.meanRadiusMm, stats.lostToAim]) {
    assert.equal(value, 0);
  }
});

test("the group position is described in words", () => {
  assert.equal(describeOffset({ x: 6.04, y: -3 }, 1), "6.0 mm right, 3.0 mm low");
  assert.equal(describeOffset({ x: 0.2, y: 0.3 }, 1), null);
});

const training = (date: string, gunId: string | null = null): TrainingWithTargets => ({
  id: date + gunId, date, gunId, targetTypeId: TYPE.id, notes: "", createdAt: 0,
  targets: [{
    id: date, trainingId: date, createdAt: 0, misses: 0, serialNumber: "", photo: null,
    shots: [{ x: 0, y: 0 }],
  }],
});
const filter: Filter = {
  targetTypeId: TYPE.id, gunId: null, period: "all", from: "", to: "", groupBy: "training",
};

test("custom periods include both days", () => {
  const all = [training("2026-03-01"), training("2026-02-01"), training("2026-01-31")];
  const found = applyFilter(all, { ...filter, period: "custom", from: "2026-02-01", to: "2026-03-01" });
  assert.deepEqual(found.map((t) => t.date), ["2026-02-01", "2026-03-01"]);
});

test("30 days include today", () => {
  const range = periodRange({ ...filter, period: "30d" }, new Date(2026, 11, 30));
  assert.equal(range.from, "2026-12-01");
});

test("gun and discipline filters", () => {
  const all = [training("2026-01-01", "a"), training("2026-01-02", "b")];
  assert.equal(applyFilter(all, { ...filter, gunId: "a" }).length, 1);
  assert.equal(applyFilter(all, { ...filter, targetTypeId: "rifle-50m" }).length, 0);
});

test("weeks start on Monday", () => {
  // 2026-12-27 is a Sunday, 2026-12-28 a Monday.
  const buckets = toBuckets([training("2026-12-27"), training("2026-12-28")], "week", TYPE);
  assert.deepEqual(buckets.map((b) => b.key), ["2026-12-21", "2026-12-28"]);
});

test("months without training appear as zero", () => {
  const months = monthlyActivity([training("2026-01-31"), training("2026-03-01")]);
  assert.deepEqual(months.map((m) => m.trainings), [1, 0, 1]);
});

test("the trend compares the later half with the earlier half", () => {
  assert.equal(trend([1, 1, 3, 3]), 2);
  assert.equal(trend([1, 2]), null);
});

test("a single training ignores the other filters and gives one point per target", () => {
  const one = { ...training("2020-01-01", "a"), id: "one" };
  one.targets = [one.targets[0], one.targets[0]];
  const found = applyFilter([one, training("2026-01-02")], { ...filter, period: "30d", gunId: "b", trainingId: "one" });
  assert.deepEqual(found, [one]);
  assert.equal(targetBuckets(one, TYPE).length, 2);
});

test("every point knows how much it is based on", () => {
  const [week] = toBuckets([training("2026-12-28"), training("2026-12-29")], "week", TYPE);
  assert.equal(week.trainings, 2);
  assert.equal(week.targets, 2);
});
