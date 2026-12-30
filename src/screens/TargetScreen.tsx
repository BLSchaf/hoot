import { useEffect, useMemo, useState } from "react";
import type { Target, TrainingWithTargets } from "../data/types.ts";
import { db, deleteTarget, findOrCreateTraining, newId, useSettings } from "../data/database.ts";
import { scoreShot, type Shot } from "../scoring/score.ts";
import { targetTypeById, type TargetType } from "../scoring/targets.ts";
import { calculateStats } from "../stats/stats.ts";
import { photoQueue, rotateQuarter, scanPhoto } from "../scan/scan.ts";
import { goBack, goTo, type Route } from "../router.ts";
import { savedMessage } from "../owl/advice.ts";
import { Owl } from "../owl/Owl.tsx";
import { Icon } from "../components/Icon.tsx";
import { ShotEditor } from "../components/ShotEditor.tsx";
import { Sheet } from "../components/Sheet.tsx";
import { Confetti } from "../components/Confetti.tsx";

interface Props {
  route: Extract<Route, { screen: "newTarget" | "editTarget" }>;
  trainings: TrainingWithTargets[];
  onScanNext: () => void;
}

/** Decides what the editor has to do: scan a photo, start empty, or edit. */
export function TargetScreen({ route, trainings, onScanNext }: Props) {
  // Several photos can be chosen at once. Each one gets a fresh editor.
  const [current, setCurrent] = useState(() => ({
    number: 0,
    file: route.screen === "newTarget" && route.fromPhoto ? photoQueue.next() : null,
  }));
  const training = route.screen === "editTarget"
    ? trainings.find((t) => t.targets.some((target) => target.id === route.id))
    : trainings.find((t) => t.id === route.trainingId);
  const existing = route.screen === "editTarget"
    ? training?.targets.find((target) => target.id === route.id)
    : undefined;

  // After reloading the page, the chosen photo or a deleted target is gone.
  const nothingToShow = route.screen === "editTarget" ? !existing : route.fromPhoto && !current.file;
  useEffect(() => {
    if (nothingToShow) goTo("/", true);
  }, [nothingToShow]);
  if (nothingToShow) return null;

  const typeId = training?.targetTypeId ?? (route.screen === "newTarget" ? route.targetTypeId : "");
  const nextPhoto = () => setCurrent(({ number }) => ({ number: number + 1, file: photoQueue.next() }));

  return (
    <TargetEditor
      key={current.number}
      type={targetTypeById(typeId)} file={current.file} existing={existing} trainings={trainings}
      getTrainingId={async () =>
        training?.id ?? findOrCreateTraining(typeId, route.screen === "newTarget" ? route.gunId : null)}
      onNextPhoto={nextPhoto} onScanNext={onScanNext}
    />
  );
}

interface EditorProps {
  type: TargetType;
  file: File | null;
  existing: Target | undefined;
  trainings: TrainingWithTargets[];
  getTrainingId: () => Promise<string>;
  onNextPhoto: () => void;
  onScanNext: () => void;
}

type Step =
  | { name: "scanning" }
  | { name: "failed"; reason: string }
  | { name: "editing" }
  | { name: "saved"; target: Target; isBest: boolean };

function TargetEditor({ type, file, existing, trainings, getTrainingId, onNextPhoto, onScanNext }: EditorProps) {
  const settings = useSettings();
  const [step, setStep] = useState<Step>(file ? { name: "scanning" } : { name: "editing" });
  const [photo, setPhoto] = useState<Blob | null>(existing?.photo ?? null);
  const [shots, setShots] = useState<Shot[]>(existing?.shots ?? []);
  const [selected, setSelected] = useState<number | null>(null);
  const [history, setHistory] = useState<Shot[][]>([]);
  const [chosenFired, setChosenFired] = useState<number | null>(
    existing ? existing.shots.length + existing.misses : null,
  );
  const [serialNumber, setSerialNumber] = useState(existing?.serialNumber ?? "");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState<"discard" | "delete" | null>(null);
  const photoUrl = useObjectUrl(photo);

  useEffect(() => {
    if (!file) return;
    let isGone = false;
    scanPhoto(file, type.id).then(
      (result) => {
        if (isGone) return;
        const distance = (s: Shot) => Math.hypot(s.x, s.y);
        setShots(result.shots.sort((a, b) => distance(a) - distance(b)));
        setPhoto(result.photo);
        setStep({ name: "editing" });
      },
      (reason: Error) => { if (!isGone) setStep({ name: "failed", reason: reason.message }); },
    );
    return () => { isGone = true; };
  }, [file, type]);

  const fired = chosenFired ?? settings.shotsPerTarget;
  const misses = Math.max(0, fired - shots.length);
  const extra = Math.max(0, shots.length - fired);
  const stats = calculateStats([{ shots, misses }], type);
  const scores = shots.map((shot) => scoreShot(shot, type));
  const closeCalls = scores.filter((score) => isCloseCall(score.distanceToLineMm, type)).length;
  const hasChanges = history.length > 0 || (file !== null && step.name === "editing");

  const remember = () => setHistory([...history, shots]);
  const addShot = (shot: Shot) => {
    remember();
    setShots([...shots, shot]);
    setSelected(shots.length);
  };
  const removeShot = (index: number) => {
    remember();
    setShots(shots.filter((_, i) => i !== index));
    setSelected(null);
  };
  const undo = () => {
    setShots(history[history.length - 1]);
    setHistory(history.slice(0, -1));
    setSelected(null);
  };
  const rotate = async () => {
    if (!photo) return;
    const rotated = await rotateQuarter({ photo, shots });
    setPhoto(rotated.photo);
    setShots(rotated.shots);
    // Older steps belong to the picture before it was turned.
    setHistory([]);
  };

  const save = async () => {
    setIsBusy(true);
    setError("");
    try {
      const target: Target = {
        id: existing?.id ?? newId(),
        trainingId: existing?.trainingId ?? (await getTrainingId()),
        createdAt: existing?.createdAt ?? Date.now(),
        shots, misses, serialNumber: serialNumber.trim(), photo,
      };
      await db.targets.put(target);
      // Asks the browser not to clean up our data when space gets low.
      void navigator.storage?.persist?.();
      if (existing) goBack();
      else setStep({ name: "saved", target, isBest: isPersonalBest(target, type, trainings) });
    } catch {
      setError("Saving failed. Is the storage of this device full?");
    } finally {
      setIsBusy(false);
    }
  };

  if (step.name === "scanning") {
    return (
      <div className="full-message">
        <div className="searching"><Owl mood="think" size={170} /></div>
        <h1>Investigating…</h1>
        <p>Looking for every hole on your target.</p>
        <button className="button quiet" onClick={goBack}>Cancel</button>
      </div>
    );
  }

  if (step.name === "failed") {
    return (
      <div className="full-message">
        <Owl mood="worried" size={160} />
        <h1>I can't find the target</h1>
        <p>{step.reason} Make sure that the whole target is visible, lies flat and isn't in deep shadow. Also check the discipline: {type.name}.</p>
        <button className="button primary" onClick={onScanNext}><Icon name="camera" /> Try another photo</button>
        <button className="button" onClick={() => setStep({ name: "editing" })}><Icon name="tap" /> Enter by hand</button>
        <button className="button quiet" onClick={goBack}>Cancel</button>
      </div>
    );
  }

  if (step.name === "saved") {
    const { target, isBest } = step;
    const advice = savedMessage(stats, isBest);
    const photosLeft = photoQueue.length();
    return (
      <div className="full-message">
        {isBest && <Confetti />}
        <Owl mood={advice.mood} size={170} />
        <p className="hero-number">{stats.totalRings}<small>{stats.totalDecimal.toFixed(1)} in decimals</small></p>
        <p>{advice.text}</p>
        {photosLeft > 0 ? (
          <button className="button primary large" onClick={onNextPhoto}>Next photo ({photosLeft} left)</button>
        ) : (
          <button className="button primary large" onClick={onScanNext}><Icon name="camera" /> Scan next target</button>
        )}
        <button className="button" onClick={() => goTo(`/training/${target.trainingId}`, true)}>View training</button>
      </div>
    );
  }

  return (
    <div className="editor">
      <header className="top-bar">
        <button className="icon-button" onClick={() => (hasChanges ? setQuestion("discard") : goBack())} aria-label="Close">
          <Icon name="close" />
        </button>
        <h1>{type.shortName}</h1>
        <button className="icon-button" onClick={undo} disabled={history.length === 0} aria-label="Undo"><Icon name="undo" /></button>
      </header>

      <div className="editor-target">
        <ShotEditor
          type={type} photoUrl={photoUrl} shots={shots} selected={selected} onSelect={setSelected}
          onAdd={addShot} onMoveStart={remember} onDelete={removeShot}
          onMove={(index, shot) => setShots((all) => all.map((s, i) => (i === index ? shot : s)))}
        />
        <p className="hint centred">
          {selected === null
            ? "Tap the paper to add a shot, tap a shot to select it."
            : "Drag anywhere to move the selected shot."}
        </p>
      </div>

      <div className="editor-panel">
        <div className="score-line">
          <p className="hero-number">{stats.totalRings}<small>{stats.totalDecimal.toFixed(1)} in decimals</small></p>
          <div className="stepper">
            <span>Shots fired</span>
            <div>
              <button className="icon-button" aria-label="One shot less" disabled={fired <= 1} onClick={() => setChosenFired(fired - 1)}><Icon name="minus" /></button>
              <output>{fired}</output>
              <button className="icon-button" aria-label="One shot more" onClick={() => setChosenFired(fired + 1)}><Icon name="plus" /></button>
            </div>
          </div>
        </div>

        <ul className="shot-chips" aria-label="Shots">
          {shots.map((_, i) => (
            <li key={i}>
              <button
                className={`chip${isCloseCall(scores[i].distanceToLineMm, type) ? " close-call" : ""}`}
                aria-pressed={i === selected} onClick={() => setSelected(i === selected ? null : i)}
              >
                {scores[i].decimal.toFixed(1)}{scores[i].innerTen && "★"}
              </button>
            </li>
          ))}
        </ul>
        {selected !== null && (
          <button className="button danger" onClick={() => removeShot(selected)}>
            <Icon name="trash" size={20} /> Remove shot {scores[selected]?.decimal.toFixed(1)}
          </button>
        )}

        {misses > 0 && (
          <p className="notice">
            <strong>{shots.length} of {fired} shots marked.</strong> Tap the missing {misses === 1 ? "hole" : "holes"} on the target. Two shots through one hole? Mark it twice. Whatever stays unmarked counts as 0.
          </p>
        )}
        {extra > 0 && <p className="notice"><strong>{shots.length} shots marked, but {fired} fired.</strong> Remove a wrong one, or save it as {shots.length} shots.</p>}
        {closeCalls > 0 && <p className="hint">Dashed scores are close to a ring line. Please check them on the paper.</p>}

        <details className="more">
          <summary>More options</summary>
          <label className="field">
            <span>Number on the target</span>
            <input value={serialNumber} inputMode="numeric" maxLength={20} placeholder="optional" onChange={(e) => setSerialNumber(e.target.value)} />
          </label>
          {isKnownNumber(serialNumber, existing?.id, trainings) && (
            <p className="notice">You already saved a target with this number.</p>
          )}
          {photo && <button className="button" onClick={rotate}><Icon name="rotate" size={20} /> Turn the photo</button>}
          {existing && <button className="button danger" onClick={() => setQuestion("delete")}><Icon name="trash" size={20} /> Delete target</button>}
        </details>
      </div>

      <footer className="save-bar">
        {error && <p className="notice" role="alert">{error}</p>}
        <button className="button primary large" disabled={isBusy || shots.length + misses === 0} onClick={save}>
          {misses > 0 ? `Save with ${misses} ${misses === 1 ? "miss" : "misses"}` : extra > 0 ? `Save as ${shots.length} shots` : "Save target"}
        </button>
      </footer>

      {question === "discard" && (
        <Sheet title="Leave without saving?" onClose={() => setQuestion(null)}>
          <button className="button danger large" onClick={goBack}>Discard changes</button>
          <button className="button" onClick={() => setQuestion(null)}>Keep editing</button>
        </Sheet>
      )}
      {question === "delete" && existing && (
        <Sheet title="Delete this target?" onClose={() => setQuestion(null)}>
          <p>Its shots and photo will be gone for good.</p>
          <button className="button danger large" onClick={async () => { await deleteTarget(existing); goBack(); }}>Delete target</button>
          <button className="button" onClick={() => setQuestion(null)}>Keep it</button>
        </Sheet>
      )}
    </div>
  );
}

/** Nearer to a ring line than the detection is precise. */
function isCloseCall(distanceToLineMm: number, type: TargetType): boolean {
  return distanceToLineMm < type.calibreMm * 0.15;
}

function isKnownNumber(serialNumber: string, ownId: string | undefined, trainings: TrainingWithTargets[]): boolean {
  const number = serialNumber.trim();
  return number !== "" && trainings.some((t) => t.targets.some((x) => x.serialNumber === number && x.id !== ownId));
}

/** Only compares targets of the same discipline with the same number of shots. */
function isPersonalBest(target: Target, type: TargetType, trainings: TrainingWithTargets[]): boolean {
  const fired = target.shots.length + target.misses;
  const total = calculateStats([target], type).totalDecimal;
  const earlier = trainings
    .filter((t) => t.targetTypeId === type.id && !t.isExample)
    .flatMap((t) => t.targets)
    .filter((t) => t.id !== target.id && t.shots.length + t.misses === fired);
  return earlier.length > 0 && earlier.every((t) => calculateStats([t], type).totalDecimal < total);
}

function useObjectUrl(blob: Blob | null): string | null {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return url;
}
