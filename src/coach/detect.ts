import type { Shot } from "../scoring/score.ts";
import type { TargetType } from "../scoring/targets.ts";
import { centreOf } from "../stats/stats.ts";

/**
 * Looks for a typical picture in the shots. Every group of shots has some
 * offset and some shape by pure chance. So a finding is only reported if a
 * random group would show it in about 2 of 100 cases, and it only counts as
 * confirmed if several trainings show the same.
 */
export type Direction = "right" | "highRight" | "high" | "highLeft" | "left" | "lowLeft" | "low" | "lowRight";
/** rising: from low left to high right. falling: from high left to low right. */
export type Stretch = "vertical" | "horizontal" | "rising" | "falling";
export type Pattern = Direction | Stretch | "tightOff" | "spread";

export interface Finding {
  pattern: Pattern;
  /** Where the group lies. null if that does not matter for the pattern. */
  direction: Direction | null;
  offsetMm: number;
  shotCount: number;
  /** Trainings with enough shots to compare, and how many show the same. */
  trainings: number;
  agreeing: number;
  isConfirmed: boolean;
}

export const MIN_SHOTS = 15;
const MIN_SHOTS_PER_TRAINING = 5;

/** Counter-clockwise, 45 degrees each, starting on the right. */
const DIRECTIONS: Direction[] = ["right", "highRight", "high", "highLeft", "left", "lowLeft", "low", "lowRight"];

export const ringStepMm = (type: TargetType) => (type.ringDiametersMm[1] - type.ringDiametersMm[2]) / 2;

export function directionOf(offset: Shot): Direction {
  const eighth = Math.round(Math.atan2(offset.y, offset.x) / (Math.PI / 4));
  return DIRECTIONS[(eighth + 8) % 8];
}

/** The most telling finding first. One list of shots per training. */
export function investigate(trainings: Shot[][], type: TargetType): Finding[] {
  const shots = trainings.flat();
  if (shots.length < MIN_SHOTS) return [];
  const comparable = trainings.filter((t) => t.length >= MIN_SHOTS_PER_TRAINING);
  const centre = centreOf(shots);
  const offsetMm = Math.hypot(centre.x, centre.y);
  const meanRadius = average(shots.map((s) => Math.hypot(s.x - centre.x, s.y - centre.y)));

  const finding = (pattern: Pattern, direction: Direction | null, showsIt: (t: Shot[]) => boolean): Finding => {
    const agreeing = comparable.filter(showsIt).length;
    return {
      pattern, direction, offsetMm, shotCount: shots.length, trainings: comparable.length, agreeing,
      isConfirmed: agreeing >= 2 && agreeing >= comparable.length * (2 / 3),
    };
  };
  const findings: Finding[] = [];

  if (isClearOffset(shots, type)) {
    const direction = directionOf(centre);
    // The whole group sits next to the middle, not just more shots on one side.
    const isTight = offsetMm > 1.5 * meanRadius && meanRadius < 1.25 * ringStepMm(type);
    findings.push(finding(isTight ? "tightOff" : direction, direction, (training) => {
      const own = centreOf(training);
      // At least half of the offset, seen in the same direction.
      return (own.x * centre.x + own.y * centre.y) / offsetMm > offsetMm / 2;
    }));
  }

  const shape = shapeOf(trainings);
  if (shape && shape.ratio > smallestClearRatio(shots.length)) {
    findings.push(finding(stretchName(shape.angle), null, (training) => {
      const own = shapeOf([training]);
      return own !== null && own.ratio > 1.15 && angleBetween(own.angle, shape.angle) < 30;
    }));
  }

  if (findings.length === 0 && meanRadius > ringStepMm(type)) {
    findings.push(finding("spread", null, () => true));
  }
  return findings;
}

/** Hotelling's test: compares the offset with the scatter in that direction. */
export function isClearOffset(shots: Shot[], type: TargetType): boolean {
  const n = shots.length;
  const centre = centreOf(shots);
  if (n < 5 || Math.hypot(centre.x, centre.y) < ringStepMm(type) / 2) return false;
  const { xx, yy, xy } = scatter([shots]);
  const determinant = xx * yy - xy * xy;
  if (determinant <= 0) return true; // all shots on one line or in one hole
  const strength = (n * (centre.x ** 2 * yy - 2 * centre.x * centre.y * xy + centre.y ** 2 * xx)) / determinant;
  return strength > 7.8 + 55 / n; // 2 % limit, found by simulation
}

/** Length divided by width of a random round group, exceeded in 2 % of cases. */
function smallestClearRatio(n: number): number {
  return Math.max(1.3, 1 + (3.15 + 25 / n) / Math.sqrt(n));
}

/** Direction (0 to 180 degrees) in which the shots scatter most, and how much more. */
function shapeOf(groups: Shot[][]): { angle: number; ratio: number } | null {
  const { xx, yy, xy } = scatter(groups);
  const middle = (xx + yy) / 2;
  const difference = Math.hypot((xx - yy) / 2, xy);
  if (!(middle - difference > 0)) return null;
  const angle = (Math.atan2(2 * xy, xx - yy) / 2) * (180 / Math.PI);
  return { angle: (angle + 180) % 180, ratio: Math.sqrt((middle + difference) / (middle - difference)) };
}

/**
 * Variances of the shots around the middle of their own training. Otherwise
 * two round groups in different places would look like one long group.
 */
function scatter(groups: Shot[][]) {
  let xx = 0, yy = 0, xy = 0, count = 0, used = 0;
  for (const group of groups) {
    if (group.length < 2) continue;
    const centre = centreOf(group);
    for (const shot of group) {
      xx += (shot.x - centre.x) ** 2;
      yy += (shot.y - centre.y) ** 2;
      xy += (shot.x - centre.x) * (shot.y - centre.y);
    }
    count += group.length;
    used++;
  }
  const divisor = Math.max(1, count - used);
  return { xx: xx / divisor, yy: yy / divisor, xy: xy / divisor };
}

function stretchName(angle: number): Stretch {
  return (["horizontal", "rising", "vertical", "falling"] as const)[Math.round(angle / 45) % 4];
}

function angleBetween(a: number, b: number): number {
  const difference = Math.abs(a - b) % 180;
  return Math.min(difference, 180 - difference);
}

const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
