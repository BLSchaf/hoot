import { changeSettings, db, loadTrainings } from "./database.ts";
import type { Gun, Target, Training } from "./types.ts";
import { scoreShot } from "../scoring/score.ts";
import { targetTypeById } from "../scoring/targets.ts";
import { text } from "../language/language.ts";

interface BackupFile {
  app: "shooting-log";
  version: 1;
  trainings: Training[];
  targets: (Omit<Target, "photo"> & { photo: string | null })[];
  guns: Gun[];
}

export async function createBackup(): Promise<Blob> {
  const targets = await db.targets.toArray();
  const backup: BackupFile = {
    app: "shooting-log",
    version: 1,
    trainings: await db.trainings.toArray(),
    guns: await db.guns.toArray(),
    targets: await Promise.all(
      targets.map(async (t) => ({ ...t, photo: t.photo ? await blobToText(t.photo) : null })),
    ),
  };
  return new Blob([JSON.stringify(backup)], { type: "application/json" });
}

/** Adds everything from a backup. Entries that already exist are replaced. */
export async function restoreBackup(file: Blob): Promise<number> {
  let backup: BackupFile;
  try {
    backup = JSON.parse(await file.text());
  } catch {
    throw new Error(text.settings.notABackup);
  }
  if (backup?.app !== "shooting-log") throw new Error(text.settings.otherApp);

  const targets = await Promise.all(
    backup.targets.map(async (t) => ({ ...t, photo: t.photo ? await textToBlob(t.photo) : null })),
  );
  // Either everything is written or nothing.
  await db.transaction("rw", db.trainings, db.targets, db.guns, async () => {
    await db.trainings.bulkPut(backup.trainings);
    await db.targets.bulkPut(targets);
    await db.guns.bulkPut(backup.guns);
  });
  return backup.trainings.length;
}

/** One line per shot, for Excel or your own analysis. */
export async function createCsv(): Promise<Blob> {
  const guns = new Map((await db.guns.toArray()).map((gun) => [gun.id, gun.name]));
  // German Excel expects "1,5" and ";" where English Excel expects "1.5" and ",".
  const usesComma = (1.5).toLocaleString().includes(",");
  const separator = usesComma ? ";" : ",";
  const number = (n: number, digits: number) =>
    usesComma ? n.toFixed(digits).replace(".", ",") : n.toFixed(digits);
  const quoted = (s: string) => {
    // A leading = + - @ would be run as a formula by Excel.
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return `"${safe.replaceAll('"', '""')}"`;
  };

  const names = text.csv;
  const lines = [
    [
      names.date, names.discipline, names.gun, names.target, names.number, names.ring,
      names.decimal, names.innerTen, names.x, names.y, names.notes,
    ].join(separator),
  ];
  for (const training of (await loadTrainings()).reverse()) {
    const type = targetTypeById(training.targetTypeId);
    training.targets.forEach((target, i) => {
      const start = [
        training.date, quoted(text.disciplines[type.id].name), quoted(guns.get(training.gunId ?? "") ?? ""),
        i + 1, quoted(target.serialNumber),
      ];
      const notes = quoted(training.notes);
      for (const shot of target.shots) {
        const score = scoreShot(shot, type);
        lines.push([
          ...start, score.ring, number(score.decimal, 1), score.innerTen ? 1 : 0,
          number(shot.x, 2), number(shot.y, 2), notes,
        ].join(separator));
      }
      for (let miss = 0; miss < target.misses; miss++) {
        lines.push([...start, 0, number(0, 1), 0, "", "", notes].join(separator));
      }
    });
  }
  // The invisible first character tells Excel that this is UTF-8.
  return new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv" });
}

export function download(blob: Blob, fileName: string): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

export async function downloadBackup(): Promise<void> {
  const day = new Date().toISOString().slice(0, 10);
  download(await createBackup(), `shooting-backup-${day}.json`);
  await changeSettings({ lastBackupAt: Date.now() });
}

function blobToText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function textToBlob(dataUrl: string): Promise<Blob> {
  // Only accept embedded pictures, never a link to somewhere else.
  if (!dataUrl.startsWith("data:image/")) throw new Error(text.settings.brokenPhoto);
  return (await fetch(dataUrl)).blob();
}
