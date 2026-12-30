import { useRef, useState } from "react";
import { changeSettings, db, newId, useGuns, useSettings } from "../data/database.ts";
import type { TrainingWithTargets } from "../data/types.ts";
import { createCsv, download, downloadBackup, restoreBackup } from "../data/backup.ts";
import { addExamples, removeExamples } from "../data/examples.ts";
import { Sheet } from "../components/Sheet.tsx";
import { Icon } from "../components/Icon.tsx";
import { Segmented } from "../components/Segmented.tsx";
import { chooseLanguage, currentLanguage, locale, text, type Language } from "../language/language.ts";
import { CoachSettings } from "../coach/index.tsx"; // coach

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
      setMessage(text.settings.gunInUse);
      return;
    }
    await db.guns.delete(id);
  };
  const restore = async (chosen: File | undefined) => {
    if (!chosen) return;
    try {
      const count = await restoreBackup(chosen);
      setMessage(text.settings.restored(count));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : text.settings.restoringFailed);
    }
  };

  return (
    <Sheet title={text.settings.title} onClose={onClose}>
      {/* In both languages, so that everybody finds the way back. */}
      <Segmented<Language>
        label="Sprache / Language" value={currentLanguage()}
        options={[{ value: "de", label: "Deutsch" }, { value: "en", label: "English" }]}
        onChange={(language) => { setMessage(""); chooseLanguage(language); }}
      />
      <div className="field-row">
        <label className="field">
          <span>{text.settings.name}</span>
          <input value={settings.shooterName} maxLength={30} onChange={(e) => changeSettings({ shooterName: e.target.value })} />
        </label>
        <label className="field">
          <span>{text.settings.shotsPerTarget}</span>
          <select value={settings.shotsPerTarget} onChange={(e) => changeSettings({ shotsPerTarget: Number(e.target.value) })}>
            {[1, 2, 3, 5, 10, 15, 20].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
      </div>

      <h3>{text.settings.guns}</h3>
      <ul className="gun-list">
        {guns.map((gun) => (
          <li key={gun.id}>
            {gun.name}
            <button className="icon-button small" onClick={() => removeGun(gun.id)} aria-label={text.settings.removeGun(gun.name)}><Icon name="trash" size={20} /></button>
          </li>
        ))}
      </ul>
      <form className="inline-form" onSubmit={(e) => { e.preventDefault(); void addGun(); }}>
        <input value={newGun} maxLength={40} aria-label={text.settings.newGun} placeholder={text.settings.newGunExample} onChange={(e) => setNewGun(e.target.value)} />
        <button className="button" disabled={!newGun.trim()}>{text.settings.addGun}</button>
      </form>

      <CoachSettings />{/* coach */}

      <h3>{text.settings.yourData}</h3>
      <p className="hint">
        {text.settings.onThisDevice} {settings.lastBackupAt
          ? text.settings.lastBackup(new Date(settings.lastBackupAt).toLocaleDateString(locale))
          : text.settings.noBackup} {text.settings.backupHint}
      </p>
      <div className="button-row">
        <button className="button" onClick={downloadBackup}><Icon name="download" size={20} /> {text.settings.backUp}</button>
        <button className="button" onClick={() => file.current!.click()}><Icon name="upload" size={20} /> {text.settings.restore}</button>
      </div>
      <button className="button" onClick={async () => download(await createCsv(), "shooting-shots.csv")}>
        <Icon name="table" size={20} /> {text.settings.exportCsv}
      </button>
      <button className="button quiet" onClick={hasExamples ? removeExamples : addExamples}>
        {hasExamples ? text.settings.removeExamples : text.settings.addExamples}
      </button>
      {message && <p className="notice" role="status">{message}</p>}
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = ""; }} />
    </Sheet>
  );
}
