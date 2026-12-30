import { scoreShot, type Shot } from "../scoring/score.ts";
import type { TargetType } from "../scoring/targets.ts";
import { formatNumber, text } from "../language/language.ts";

/** What a target, a training or a whole month boils down to. */
export interface Stats {
  /** All fired shots, including misses. */
  shotCount: number;
  misses: number;
  innerTens: number;
  totalRings: number;
  totalDecimal: number;
  /** Averages per fired shot. A miss counts as 0. */
  averageRing: number;
  averageDecimal: number;
  /** Middle of the group in mm from the target centre. x: right, y: up. */
  centre: Shot;
  /** Average distance of the shots from the middle of the group. */
  meanRadiusMm: number;
  /** Largest distance between two shots. */
  extremeSpreadMm: number;
  /** Average decimals lost per hit because the group is not centred. */
  lostToAim: number;
  /** Average decimals lost per hit because the shots are scattered. */
  lostToSpread: number;
  /** How many shots per ring; index 0 = misses, 10 = tens. */
  ringCounts: number[];
}

interface ShotGroup {
  shots: Shot[];
  misses: number;
}

export function calculateStats(groups: ShotGroup[], type: TargetType): Stats {
  const shots = groups.flatMap((group) => group.shots);
  const misses = groups.reduce((sum, group) => sum + group.misses, 0);
  const shotCount = shots.length + misses;
  const scores = shots.map((shot) => scoreShot(shot, type));

  const ringCounts = new Array<number>(11).fill(0);
  ringCounts[0] = misses;
  for (const score of scores) ringCounts[score.ring]++;

  const totalRings = sum(scores.map((s) => s.ring));
  const totalDecimal = sum(scores.map((s) => s.decimal));
  const centre = centreOf(shots);
  const { lostToAim, lostToSpread } = explainLostPoints(shots, centre, type);

  return {
    shotCount,
    misses,
    innerTens: scores.filter((s) => s.innerTen).length,
    totalRings,
    totalDecimal,
    averageRing: shotCount ? totalRings / shotCount : 0,
    averageDecimal: shotCount ? totalDecimal / shotCount : 0,
    centre,
    meanRadiusMm: average(shots.map((s) => Math.hypot(s.x - centre.x, s.y - centre.y))),
    extremeSpreadMm: largestDistance(shots),
    lostToAim,
    lostToSpread,
    ringCounts,
  };
}

/**
 * Move the whole group onto the centre and score it again. What this gains was
 * lost to aim (or sight settings). What is still missing to 10.9 was lost
 * because the shots are scattered.
 */
function explainLostPoints(shots: Shot[], centre: Shot, type: TargetType) {
  if (shots.length === 0) return { lostToAim: 0, lostToSpread: 0 };
  const averageScore = (list: Shot[]) => average(list.map((s) => scoreShot(s, type).decimal));
  const actual = averageScore(shots);
  const centred = averageScore(shots.map((s) => ({ x: s.x - centre.x, y: s.y - centre.y })));
  const lostToAim = Math.max(0, centred - actual);
  return { lostToAim, lostToSpread: 10.9 - actual - lostToAim };
}

export function centreOf(shots: Shot[]): Shot {
  return { x: average(shots.map((s) => s.x)), y: average(shots.map((s) => s.y)) };
}

function largestDistance(shots: Shot[]): number {
  // The two outermost shots always lie on the outline of the group. With many
  // shots it is enough to look at the furthest shot in every direction.
  const candidates = shots.length <= 60 ? shots : outline(shots);
  let largest = 0;
  for (const a of candidates) {
    for (const b of candidates) largest = Math.max(largest, Math.hypot(a.x - b.x, a.y - b.y));
  }
  return largest;
}

function outline(shots: Shot[]): Shot[] {
  const outer = new Set<Shot>();
  for (let degrees = 0; degrees < 360; degrees += 3) {
    const x = Math.cos((degrees * Math.PI) / 180);
    const y = Math.sin((degrees * Math.PI) / 180);
    outer.add(shots.reduce((far, s) => (s.x * x + s.y * y > far.x * x + far.y * y ? s : far)));
  }
  return [...outer];
}

/** "6 mm right, 3 mm low", or null if the group is (almost) centred. */
export function describeOffset(centre: Shot, toleranceMm: number): string | null {
  const parts: string[] = [];
  if (Math.abs(centre.x) >= toleranceMm) {
    parts.push(`${formatNumber(Math.abs(centre.x), 1)} mm ${centre.x > 0 ? text.offset.right : text.offset.left}`);
  }
  if (Math.abs(centre.y) >= toleranceMm) {
    parts.push(`${formatNumber(Math.abs(centre.y), 1)} mm ${centre.y > 0 ? text.offset.high : text.offset.low}`);
  }
  return parts.length ? parts.join(", ") : null;
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const average = (values: number[]) => (values.length ? sum(values) / values.length : 0);
