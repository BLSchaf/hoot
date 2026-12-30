import { db, newId, toDay } from "./database.ts";
import type { Target, Training } from "./types.ts";

/**
 * Invented trainings, so that the analysis can be tried out before there is
 * enough real data. The shooter slowly improves and drifts from lower left to
 * the middle. All of them are marked with isExample.
 */
export async function addExamples(): Promise<void> {
  const trainings: Training[] = [];
  const targets: Target[] = [];
  const weeks = 20;
  for (let week = 0; week < weeks; week++) {
    const progress = week / (weeks - 1);
    if (week % 6 === 4) continue; // nobody trains every week
    const day = new Date();
    day.setDate(day.getDate() - (weeks - week) * 7 + Math.floor(Math.random() * 3));
    const training: Training = {
      id: newId(), date: toDay(day), targetTypeId: "air-pistol-10m", gunId: null,
      notes: "", createdAt: day.getTime(), isExample: true,
    };
    trainings.push(training);

    const spread = 15 - 5 * progress;
    const sheets = 3 + Math.floor(Math.random() * 3);
    for (let sheet = 0; sheet < sheets; sheet++) {
      targets.push({
        id: newId(), trainingId: training.id, createdAt: day.getTime() + sheet,
        misses: 0, serialNumber: "", photo: null,
        shots: Array.from({ length: 10 }, () => ({
          x: -7 + 8 * progress + randomNormal() * spread,
          y: -9 + 7 * progress + randomNormal() * spread,
        })),
      });
    }
  }
  await db.transaction("rw", db.trainings, db.targets, async () => {
    await db.trainings.bulkAdd(trainings);
    await db.targets.bulkAdd(targets);
  });
}

export async function removeExamples(): Promise<void> {
  await db.transaction("rw", db.trainings, db.targets, async () => {
    const examples = (await db.trainings.toArray()).filter((t) => t.isExample).map((t) => t.id);
    await db.targets.where("trainingId").anyOf(examples).delete();
    await db.trainings.bulkDelete(examples);
  });
}

/** Random number around 0: mostly small, rarely larger than 2 (bell curve). */
function randomNormal(): number {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}
