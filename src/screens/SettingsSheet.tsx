import { useRef, useState } from "react";
import { changeSettings, db, newId, useGuns, useSettings } from "../data/database.ts";
import type { TrainingWithTargets } from "../data/types.ts";
import { createCsv, download, downloadBackup, restoreBackup } from "../data/backup.ts";
import { addExamples, removeExamples } from "../data/examples.ts";
import { Sheet } from "../components/Sheet.tsx";
import { Icon } from "../components/Icon.tsx";

export function SettingsSheet({ trainings, onClose }: { trainings: TrainingWithTargets[]; onClose: () => void }) {
  const settings = useSettings();
  const guns = useGuns();
  const [newGun, setNewGun] = useState("");
  const [message, setMessage] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const hasExamples = trainings.some((t) => t.isExample);

  const addGun = async () => {
    if (!newGun.trim()) return;
    await db.guns.add({ id: newId(), name: newGun.trim() });
    setNewGun("");
  };
  const removeGun = async (id: string) => {
    if (trainings.some((t) => t.gunId === id)) {
      setMessage("This gun is used in trainings, so it stays.");
      return;
    }
    await db.guns.delete(id);
  };
  const restore = async (chosen: File | undefined) => {
    if (!chosen) return;
    try {
      const count = await restoreBackup(chosen);
      setMessage(`Restored ${count} ${count === 1 ? "training" : "trainings"}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Restoring failed.");
    }
  };

  return (
    <Sheet title="Settings" onClose={onClose}>
      <div className="field-row">
        <label className="field">
          <span>Your name</span>
          <input value={settings.shooterName} maxLength={30} onChange={(e) => changeSettings({ shooterName: e.target.value })} />
        </label>
        <label className="field">
          <span>Shots per target</span>
          <select value={settings.shotsPerTarget} onChange={(e) => changeSettings({ shotsPerTarget: Number(e.target.value) })}>
            {[1, 2, 3, 5, 10, 15, 20].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
      </div>

      <h3>Guns</h3>
      <ul className="gun-list">
        {guns.map((gun) => (
          <li key={gun.id}>
            {gun.name}
            <button className="icon-button small" onClick={() => removeGun(gun.id)} aria-label={`Remove ${gun.name}`}><Icon name="trash" size={20} /></button>
          </li>
        ))}
      </ul>
      <form className="inline-form" onSubmit={(e) => { e.preventDefault(); void addGun(); }}>
        <input value={newGun} maxLength={40} aria-label="Name of the new gun" placeholder="e.g. Club pistol" onChange={(e) => setNewGun(e.target.value)} />
        <button className="button" disabled={!newGun.trim()}>Add gun</button>
      </form>

      <h3>Your data</h3>
      <p className="hint">
        Everything stays on this device. {settings.lastBackupAt
          ? `Last backup: ${new Date(settings.lastBackupAt).toLocaleDateString("en-GB")}.`
          : "You have no backup yet."} Use the backup file to move to another phone or your PC.
      </p>
      <div className="button-row">
        <button className="button" onClick={downloadBackup}><Icon name="download" size={20} /> Back up</button>
        <button className="button" onClick={() => file.current!.click()}><Icon name="upload" size={20} /> Restore</button>
      </div>
      <button className="button" onClick={async () => download(await createCsv(), "shooting-shots.csv")}>
        <Icon name="table" size={20} /> Export all shots for Excel (CSV)
      </button>
      <button className="button quiet" onClick={hasExamples ? removeExamples : addExamples}>
        {hasExamples ? "Remove example data" : "Add example data"}
      </button>
      {message && <p className="notice" role="status">{message}</p>}
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = ""; }} />
    </Sheet>
  );
}
