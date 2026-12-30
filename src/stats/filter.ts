import type { TrainingWithTargets } from "../data/types.ts";
import { toDay } from "../data/database.ts";
import type { TargetType } from "../scoring/targets.ts";
import { calculateStats, type Stats } from "./stats.ts";
import { locale, text } from "../language/language.ts";

export type Period = "30d" | "3m" | "1y" | "all" | "custom";
export type GroupBy = "training" | "week" | "month";

export interface Filter {
  targetTypeId: string;
  /** null = all guns */
  gunId: string | null;
  period: Period;
  /** Only used when the period is "custom". Days, both included. */
  from: string;
  to: string;
  groupBy: GroupBy;
  /** Set to look at one training only. All other choices are ignored then. */
  trainingId?: string | null;
}

/** First and last day of the period. null = no limit. */
export function periodRange(filter: Filter, today = new Date()): { from: string | null; to: string | null } {
  const back = (change: (d: Date) => void) => {
    const date = new Date(today);
    change(date);
    return toDay(date);
  };
  switch (filter.period) {
    case "30d": return { from: back((d) => d.setDate(d.getDate() - 29)), to: null };
    case "3m": return { from: back((d) => d.setMonth(d.getMonth() - 3)), to: null };
    case "1y": return { from: back((d) => d.setFullYear(d.getFullYear() - 1)), to: null };
    case "custom": return { from: filter.from || null, to: filter.to || null };
    case "all": return { from: null, to: null };
  }
}

/** The matching trainings, oldest first, as charts need them. */
export function applyFilter(trainings: TrainingWithTargets[], filter: Filter): TrainingWithTargets[] {
  if (filter.trainingId) return trainings.filter((t) => t.id === filter.trainingId && t.targets.length > 0);
  const { from, to } = periodRange(filter);
  return trainings
    .filter((t) => t.targetTypeId === filter.targetTypeId)
    .filter((t) => filter.gunId === null || t.gunId === filter.gunId)
    .filter((t) => (!from || t.date >= from) && (!to || t.date <= to))
    .filter((t) => t.targets.length > 0)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);
}

/** One point in a chart: a target, a training, a week or a month. */
export interface Bucket {
  key: string;
  label: string;
  trainings: number;
  targets: number;
  stats: Stats;
}

export function toBuckets(trainings: TrainingWithTargets[], groupBy: GroupBy, type: TargetType): Bucket[] {
  const groups = new Map<string, TrainingWithTargets[]>();
  for (const training of trainings) {
    const key = groupBy === "training" ? training.id
      : groupBy === "week" ? mondayOf(training.date)
      : training.date.slice(0, 7);
    groups.set(key, [...(groups.get(key) ?? []), training]);
  }
  return [...groups].map(([key, members]) => ({
    key,
    label: bucketLabel(members[0].date, groupBy),
    trainings: members.length,
    targets: members.flatMap((t) => t.targets).length,
    stats: calculateStats(members.flatMap((t) => t.targets), type),
  }));
}

/** One point per target, to look inside a single training. */
export function targetBuckets(training: TrainingWithTargets, type: TargetType): Bucket[] {
  return training.targets.map((target, i) => ({
    key: target.id, label: text.training.targetNumber(i + 1), trainings: 1, targets: 1, stats: calculateStats([target], type),
  }));
}

/** Trainings and shots per calendar month, months without training included. */
export function monthlyActivity(trainings: TrainingWithTargets[]) {
  if (trainings.length === 0) return [];
  const months: { key: string; label: string; trainings: number; targets: number; shots: number }[] = [];
  const cursor = parseDay(`${trainings[0].date.slice(0, 7)}-01`);
  const last = trainings[trainings.length - 1].date.slice(0, 7);
  while (toDay(cursor).slice(0, 7) <= last) {
    const key = toDay(cursor).slice(0, 7);
    const members = trainings.filter((t) => t.date.startsWith(key));
    months.push({
      key,
      label: formatMonth(cursor),
      trainings: members.length,
      targets: members.flatMap((t) => t.targets).length,
      shots: members.flatMap((t) => t.targets).reduce((n, t) => n + t.shots.length + t.misses, 0),
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return months;
}

/** Average of the later half minus the earlier half: is it going up? */
export function trend(values: number[]): number | null {
  if (values.length < 4) return null;
  const half = Math.floor(values.length / 2);
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
  return mean(values.slice(-half)) - mean(values.slice(0, half));
}

export function parseDay(day: string): Date {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

export function formatDay(day: string, withYear = false): string {
  return parseDay(day).toLocaleDateString(locale, {
    day: "numeric", month: "short", ...(withYear && { year: "numeric" }),
  });
}

/** "Oct ’26" – the apostrophe shows that 26 is the year, not a day. */
function formatMonth(date: Date): string {
  const month = date.toLocaleDateString(locale, { month: "short" });
  return `${month} ’${String(date.getFullYear()).slice(2)}`;
}

function bucketLabel(day: string, groupBy: GroupBy): string {
  if (groupBy === "training") return formatDay(day);
  if (groupBy === "week") return formatDay(mondayOf(day));
  return formatMonth(parseDay(day));
}

function mondayOf(day: string): string {
  const date = parseDay(day);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return toDay(date);
}
