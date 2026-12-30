import type { Settings, TrainingWithTargets } from "../data/types.ts";
import { targetTypeById, type TargetType } from "../scoring/targets.ts";
import { calculateStats, describeOffset, type Stats } from "../stats/stats.ts";
import type { OwlMood } from "./Owl.tsx";

export interface Advice {
  mood: OwlMood;
  text: string;
  /** Set if the owl suggests something the app can do right away. */
  action?: "backup";
}

/** The most useful thing to say on the home screen. */
export function homeAdvice(trainings: TrainingWithTargets[], settings: Settings): Advice {
  const real = trainings.filter((t) => !t.isExample && t.targets.length > 0);
  if (real.length === 0) {
    return {
      mood: "happy",
      text: "Hoot! I'm Officer Hoot. Show me a target and I'll investigate every single hole.",
    };
  }
  if (needsBackup(real, settings)) {
    return {
      mood: "worried",
      text: "Your trainings exist only on this device. Let's secure the evidence with a backup!",
      action: "backup",
    };
  }
  const type = targetTypeById(real[0].targetTypeId);
  return groupAdvice(calculateStats(real[0].targets, type), type);
}

const DAY = 24 * 60 * 60 * 1000;

function needsBackup(real: TrainingWithTargets[], settings: Settings): boolean {
  if (settings.lastBackupAt === null) return real.length >= 3;
  const newest = Math.max(...real.flatMap((t) => t.targets.map((target) => target.createdAt)));
  return newest > settings.lastBackupAt && Date.now() - settings.lastBackupAt > 30 * DAY;
}

/**
 * Says where the points went. With few shots the middle of a group is partly
 * chance, so the owl only talks about aim if the offset is clearly larger.
 */
export function groupAdvice(stats: Stats, type: TargetType): Advice {
  const hits = stats.shotCount - stats.misses;
  if (hits < 5) {
    return { mood: "think", text: "A few more shots and I can tell you where your points are hiding." };
  }
  const offset = clearOffset(stats, type);
  if (offset && stats.lostToAim >= stats.lostToSpread * 0.5) {
    return {
      mood: "think",
      text: `Case solved: your group sits ${offset}. Moving it to the centre is worth ${stats.lostToAim.toFixed(1)} rings per shot.`,
    };
  }
  if (offset) {
    return {
      mood: "happy",
      text: `Your group sits ${offset}, but most points go to spread (${stats.lostToSpread.toFixed(1)} per shot). Steady hold first, sights second.`,
    };
  }
  return {
    mood: "happy",
    text: `${hits} shots and no clear aiming error. Leave the sights alone: ${stats.lostToSpread.toFixed(1)} rings per shot go to spread.`,
  };
}

/** The offset in words, but only if it is very unlikely to be chance. */
export function clearOffset(stats: Stats, type: TargetType): string | null {
  const hits = stats.shotCount - stats.misses;
  if (hits < 5) return null;
  // For round groups, the scatter per direction is the mean radius / 1.25.
  const uncertainty = (2 * (stats.meanRadiusMm / 1.25)) / Math.sqrt(hits);
  return describeOffset(stats.centre, Math.max(uncertainty, type.calibreMm / 4));
}

/** Shown after a target was saved. */
export function savedMessage(stats: Stats, isBest: boolean): Advice {
  if (isBest) return { mood: "cheer", text: "New personal best! I'm writing that in the official report." };
  if (stats.averageRing >= 9) return { mood: "cheer", text: "Sharp eyes! Almost owl-like." };
  if (stats.innerTens > 0) return { mood: "cheer", text: "I spotted an inner ten in there. Hoot hoot!" };
  if (stats.averageRing >= 7) return { mood: "cheer", text: "Solid work, partner. The paper confessed everything." };
  return { mood: "happy", text: "Filed and stamped. Every target teaches us something." };
}
