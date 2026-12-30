import type { Shot } from "../scoring/score.ts";

/** One visit to the range with one discipline. */
export interface Training {
  id: string;
  /** Local day, e.g. "2026-12-30". */
  date: string;
  targetTypeId: string;
  gunId: string | null;
  notes: string;
  createdAt: number;
  /** Example trainings can be removed again with one tap. */
  isExample?: boolean;
  focus?: string; // coach: the exercise the shooter worked on
}

/** One sheet of paper. */
export interface Target {
  id: string;
  trainingId: string;
  createdAt: number;
  shots: Shot[];
  /** Shots that did not hit the paper rings at all. They count as 0. */
  misses: number;
  /** Printed number on the paper, if the shooter wants to keep it. */
  serialNumber: string;
  /** Straightened photo. Missing if the shots were tapped in by hand. */
  photo: Blob | null;
  calls?: Shot[]; // coach: where the shooter expected the shots
}

export interface Gun {
  id: string;
  name: string;
}

export interface Settings {
  id: "settings";
  shooterName: string;
  shotsPerTarget: number;
  lastTargetTypeId: string;
  lastGunId: string | null;
  lastBackupAt: number | null;
}

export const DEFAULT_SETTINGS: Settings = {
  id: "settings",
  shooterName: "",
  shotsPerTarget: 10,
  lastTargetTypeId: "air-pistol-10m",
  lastGunId: null,
  lastBackupAt: null,
};

/** A training together with its targets, oldest target first. */
export interface TrainingWithTargets extends Training {
  targets: Target[];
}
