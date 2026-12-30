import { useRef, useState } from "react";
import { changeSettings, useGuns, useSettings } from "../data/database.ts";
import type { TrainingWithTargets } from "../data/types.ts";
import { TARGET_TYPES } from "../scoring/targets.ts";
import { photoQueue } from "../scan/scan.ts";
import { goTo } from "../router.ts";
import { Sheet } from "../components/Sheet.tsx";
import { Icon } from "../components/Icon.tsx";

interface Props {
  /** Set if the target is added to a certain training. */
  training: TrainingWithTargets | null;
  onClose: () => void;
}

export function ScanSheet({ training, onClose }: Props) {
  const settings = useSettings();
  const guns = useGuns();
  const [chosenType, setChosenType] = useState<string | null>(null);
  const [chosenGun, setChosenGun] = useState<string | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  const typeId = training?.targetTypeId ?? chosenType ?? settings.lastTargetTypeId;
  const lastGun = guns.some((g) => g.id === settings.lastGunId) ? settings.lastGunId! : "";
  const gunId = training ? (training.gunId ?? "") : (chosenGun ?? lastGun);

  const start = (files: FileList | null) => {
    if (files && files.length === 0) return;
    photoQueue.set(files ? [...files] : []);
    if (!training) void changeSettings({ lastTargetTypeId: typeId, lastGunId: gunId || null });
    const params = new URLSearchParams({ from: files ? "photo" : "hand", type: typeId });
    if (gunId) params.set("gun", gunId);
    if (training) params.set("training", training.id);
    goTo(`/target/new?${params}`);
  };

  return (
    <Sheet title={training ? "Add a target" : "New target"} onClose={onClose}>
      {!training && (
        <div className="field-row">
          <label className="field">
            <span>Discipline</span>
            <select value={typeId} onChange={(e) => setChosenType(e.target.value)}>
              {TARGET_TYPES.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
            </select>
          </label>
          {guns.length > 0 && (
            <label className="field">
              <span>Gun</span>
              <select value={gunId} onChange={(e) => setChosenGun(e.target.value)}>
                <option value="">Not set</option>
                {guns.map((gun) => <option key={gun.id} value={gun.id}>{gun.name}</option>)}
              </select>
            </label>
          )}
        </div>
      )}
      <button className="button primary large" onClick={() => camera.current!.click()}>
        <Icon name="camera" /> Take a photo
      </button>
      <div className="button-row">
        <button className="button" onClick={() => gallery.current!.click()}>
          <Icon name="images" /> Gallery
        </button>
        <button className="button" onClick={() => start(null)}>
          <Icon name="tap" /> By hand
        </button>
      </div>
      <p className="hint">Best results: something plain and red behind the target, even light, the whole target in the picture.</p>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => start(e.target.files)} />
      <input ref={gallery} type="file" accept="image/*" multiple hidden onChange={(e) => start(e.target.files)} />
    </Sheet>
  );
}
