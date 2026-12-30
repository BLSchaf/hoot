import type { Target, TrainingWithTargets } from "../data/types.ts";
import { scoreShot, type Shot } from "../scoring/score.ts";
import type { TargetType } from "../scoring/targets.ts";
import { centreOf } from "../stats/stats.ts";
import { directionOf, isClearOffset, ringStepMm, type Direction } from "./detect.ts";

/* ---------- Did a focus help? Trainings before and with the focus ---------- */

export type Verdict = "better" | "worse" | "unclear";

export interface Measure {
  before: number;
  after: number;
  verdict: Verdict;
}

export interface FocusReport {
  focus: string;
  trainingsBefore: number;
  trainingsAfter: number;
  isReady: boolean;
  score: Measure;
  offset: Measure;
  spread: Measure;
}

const TRAININGS_NEEDED = 2;
const SHOTS_NEEDED = 30;
const TRAININGS_COMPARED = 5;

/** Expects the trainings of one discipline, oldest first. */
export function compareFocus(trainings: TrainingWithTargets[], focus: string, type: TargetType): FocusReport {
  const start = trainings.findIndex((t) => t.focus === focus);
  const before = trainings.slice(Math.max(0, start - TRAININGS_COMPARED), start);
  const after = trainings.slice(start).filter((t) => t.focus === focus).slice(-TRAININGS_COMPARED);
  const old = describe(before, type);
  const now = describe(after, type);
  const measure = (key: "score" | "offset" | "spread", biggerIsBetter: boolean): Measure => {
    const change = now[key].value - old[key].value;
    const isClear = Math.abs(change) > 2.5 * Math.hypot(now[key].error, old[key].error);
    return {
      before: old[key].value, after: now[key].value,
      verdict: !isClear ? "unclear" : change > 0 === biggerIsBetter ? "better" : "worse",
    };
  };
  return {
    focus, trainingsBefore: before.length, trainingsAfter: after.length,
    isReady: [before, after].every((side) =>
      side.length >= TRAININGS_NEEDED && side.flatMap(hitsOf).length >= SHOTS_NEEDED),
    score: measure("score", true), offset: measure("offset", false), spread: measure("spread", false),
  };
}

export const hitsOf = (training: TrainingWithTargets): Shot[] => training.targets.flatMap((t) => t.shots);

/** The three measures, each with how far it could be off by chance. */
function describe(trainings: TrainingWithTargets[], type: TargetType) {
  const shots = trainings.flatMap(hitsOf);
  const centre = centreOf(shots);
  const radii = (list: Shot[], middle: Shot) => list.map((s) => Math.hypot(s.x - middle.x, s.y - middle.y));
  const decimals = (t: TrainingWithTargets) => [
    ...hitsOf(t).map((s) => scoreShot(s, type).decimal),
    ...new Array<number>(t.targets.reduce((n, target) => n + target.misses, 0)).fill(0),
  ];
  const own = trainings.filter((t) => hitsOf(t).length > 0);
  const centres = own.map((t) => centreOf(hitsOf(t)));
  return {
    score: withError(trainings.map(decimals)),
    spread: withError(own.map((t, i) => radii(hitsOf(t), centres[i]))),
    offset: {
      value: Math.hypot(centre.x, centre.y),
      error: Math.max(
        Math.hypot(errorOf(shots.map((s) => s.x)), errorOf(shots.map((s) => s.y))),
        Math.hypot(errorOf(centres.map((c) => c.x)), errorOf(centres.map((c) => c.y))),
      ) / Math.SQRT2,
    },
  };
}

/** Nobody shoots the same every day, so the days are compared as well as the shots. */
function withError(perTraining: number[][]) {
  const all = perTraining.flat();
  return { value: mean(all), error: Math.max(errorOf(all), errorOf(perTraining.map(mean))) };
}

/* ---------- Called shots: where did you expect them, where are they? ---------- */

export type CallVerdict = "tooFew" | "surprise" | "expected" | "fine";

export interface CallReport {
  calls: Shot[];
  hits: Shot[];
  verdict: CallVerdict;
  /** From the middle of the calls to the middle of the hits. */
  difference: Shot;
  direction: Direction;
}

/**
 * Nobody knows which hole belongs to which call, so only the middle of all
 * calls is compared with the middle of all hits. null = nothing was called.
 */
export function compareCalls(targets: Target[], type: TargetType): CallReport | null {
  const used = targets.filter((t) => t.calls?.length && t.calls.length === t.shots.length);
  const calls = used.flatMap((t) => t.calls!);
  const hits = used.flatMap((t) => t.shots);
  if (hits.length === 0) return null;
  const from = centreOf(calls);
  const to = centreOf(hits);
  const difference = { x: to.x - from.x, y: to.y - from.y };
  const error = Math.hypot(...[calls, hits].flatMap((list) =>
    [errorOf(list.map((s) => s.x)), errorOf(list.map((s) => s.y))])) / Math.SQRT2;
  const distance = Math.hypot(difference.x, difference.y);
  const isDifferent = distance > Math.max(3 * error, ringStepMm(type) / 2);
  const verdict = hits.length < 10 ? "tooFew"
    : isDifferent ? "surprise"
    : isClearOffset(hits, type) ? "expected" : "fine";
  return { calls, hits, verdict, difference, direction: directionOf(difference) };
}

const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);

/** How far an average can typically be off by chance (standard error). */
function errorOf(values: number[]): number {
  if (values.length < 2) return 0;
  const middle = mean(values);
  return Math.sqrt(mean(values.map((v) => (v - middle) ** 2)) / (values.length - 1));
}
