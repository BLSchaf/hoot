import Dexie, { type EntityTable } from "dexie";
import { useLiveQuery } from "dexie-react-hooks";
import {
  DEFAULT_SETTINGS, type Gun, type Settings, type Target, type Training, type TrainingWithTargets,
} from "./types.ts";

/**
 * Everything is stored in the browser's own database (IndexedDB) on this
 * device. Nothing is sent anywhere.
 */
export const db = new Dexie("shooting-log") as Dexie & {
  trainings: EntityTable<Training, "id">;
  targets: EntityTable<Target, "id">;
  guns: EntityTable<Gun, "id">;
  settings: EntityTable<Settings, "id">;
};

// Only fields we search by are listed here, all others are stored as well.
db.version(1).stores({
  trainings: "id, date",
  targets: "id, trainingId",
  guns: "id",
  settings: "id",
});

export const newId = () => crypto.randomUUID();

export function toDay(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** All trainings, newest first. Undefined while loading. Updates by itself. */
export function useTrainings(): TrainingWithTargets[] | undefined {
  return useLiveQuery(loadTrainings, []);
}

export async function loadTrainings(): Promise<TrainingWithTargets[]> {
  const [trainings, targets] = await Promise.all([db.trainings.toArray(), db.targets.toArray()]);
  const byTraining = new Map<string, Target[]>();
  for (const target of targets.sort((a, b) => a.createdAt - b.createdAt)) {
    byTraining.set(target.trainingId, [...(byTraining.get(target.trainingId) ?? []), target]);
  }
  return trainings
    .map((training) => ({ ...training, targets: byTraining.get(training.id) ?? [] }))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

export function useGuns(): Gun[] {
  return useLiveQuery(() => db.guns.toArray(), []) ?? [];
}

export function useSettings(): Settings {
  const stored = useLiveQuery(() => db.settings.get("settings"), []);
  return { ...DEFAULT_SETTINGS, ...stored };
}

export async function changeSettings(changes: Partial<Settings>): Promise<void> {
  const current = await db.settings.get("settings");
  await db.settings.put({ ...DEFAULT_SETTINGS, ...current, ...changes });
}

/**
 * Targets shot on the same day with the same discipline and gun belong to the
 * same training, so nobody has to create a training by hand.
 */
export async function findOrCreateTraining(
  targetTypeId: string, gunId: string | null, date = toDay(new Date()),
): Promise<string> {
  const sameDay = await db.trainings.where("date").equals(date).toArray();
  const existing = sameDay.find(
    (t) => t.targetTypeId === targetTypeId && t.gunId === gunId && !t.isExample,
  );
  if (existing) return existing.id;
  const training: Training = {
    id: newId(), date, targetTypeId, gunId, notes: "", createdAt: Date.now(),
  };
  await db.trainings.add(training);
  return training.id;
}

/** Deletes a target, and its training too if that was the last one. */
export async function deleteTarget(target: Target): Promise<void> {
  await db.transaction("rw", db.targets, db.trainings, async () => {
    await db.targets.delete(target.id);
    const left = await db.targets.where("trainingId").equals(target.trainingId).count();
    if (left === 0) await db.trainings.delete(target.trainingId);
  });
}

export async function deleteTraining(id: string): Promise<void> {
  await db.transaction("rw", db.targets, db.trainings, async () => {
    await db.targets.where("trainingId").equals(id).delete();
    await db.trainings.delete(id);
  });
}
