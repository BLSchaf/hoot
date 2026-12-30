import { useEffect, useMemo, useState } from "react";
import type { Target, TrainingWithTargets } from "../data/types.ts";
import { db, deleteTarget, findOrCreateTraining, newId, useSettings } from "../data/database.ts";
import { scoreShot, type Shot } from "../scoring/score.ts";
import { targetTypeById, type TargetType } from "../scoring/targets.ts";
import { ScanError, type ScanProblem } from "../scoring/problem.ts";
import { calculateStats } from "../stats/stats.ts";
import { photoQueue, rotateQuarter, scanPhoto } from "../scan/scan.ts";
import { goBack, goTo, type Route } from "../router.ts";
import { savedMessage } from "../owl/advice.ts";
import { Owl } from "../owl/Owl.tsx";
import { Icon } from "../components/Icon.tsx";
import { ShotEditor } from "../components/ShotEditor.tsx";
import { Sheet } from "../components/Sheet.tsx";
import { Confetti } from "../components/Confetti.tsx";
import { formatNumber, text } from "../language/language.ts";
import { CallNotice, callsForTarget, forgetCalls } from "../coach/index.tsx"; // coach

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
  | { name: "failed"; problem: ScanProblem }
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
      (error: unknown) => {
        if (!isGone) setStep({ name: "failed", problem: error instanceof ScanError ? error.problem : "stopped" });
      },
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
        ...(existing ? { calls: existing.calls } : callsForTarget(type.id)), // coach
      };
      await db.targets.put(target);
      if (target.calls && !existing) forgetCalls(); // coach
      // Asks the browser not to clean up our data when space gets low.
      void navigator.storage?.persist?.();
      if (existing) goBack();
      else setStep({ name: "saved", target, isBest: isPersonalBest(target, type, trainings) });
    } catch {
      setError(text.editor.savingFailed);
    } finally {
      setIsBusy(false);
    }
  };

  if (step.name === "scanning") {
    return (
      <div className="full-message">
        <div className="searching"><Owl mood="think" size={170} /></div>
        <h1>{text.scan.searching}</h1>
        <p>{text.scan.searchingHint}</p>
        <button className="button quiet" onClick={goBack}>{text.common.cancel}</button>
      </div>
    );
  }

  if (step.name === "failed") {
    return (
      <div className="full-message">
        <Owl mood="worried" size={160} />
        <h1>{text.scan.failed}</h1>
        <p>{text.scan.problems[step.problem]} {text.scan.failedAdvice(text.disciplines[type.id].name)}</p>
        <button className="button primary" onClick={onScanNext}><Icon name="camera" /> {text.scan.tryAnother}</button>
        <button className="button" onClick={() => setStep({ name: "editing" })}><Icon name="tap" /> {text.scan.enterByHand}</button>
        <button className="button quiet" onClick={goBack}>{text.common.cancel}</button>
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
        <p className="hero-number">{stats.totalRings}<small>{formatNumber(stats.totalDecimal, 1)} {text.common.inDecimals}</small></p>
        <p>{advice.text}</p>
        {photosLeft > 0 ? (
          <button className="button primary large" onClick={onNextPhoto}>{text.editor.nextPhoto(photosLeft)}</button>
        ) : (
          <button className="button primary large" onClick={onScanNext}><Icon name="camera" /> {text.editor.scanNext}</button>
        )}
        <button className="button" onClick={() => goTo(`/training/${target.trainingId}`, true)}>{text.editor.viewTraining}</button>
      </div>
    );
  }

  return (
    <div className="editor">
      <header className="top-bar">
        <button className="icon-button" onClick={() => (hasChanges ? setQuestion("discard") : goBack())} aria-label={text.common.close}>
          <Icon name="close" />
        </button>
        <h1>{text.disciplines[type.id].short}</h1>
        <button className="icon-button" onClick={undo} disabled={history.length === 0} aria-label={text.editor.undo}><Icon name="undo" /></button>
      </header>

      <div className="editor-target">
        <ShotEditor
          type={type} photoUrl={photoUrl} shots={shots} selected={selected} onSelect={setSelected}
          onAdd={addShot} onMoveStart={remember} onDelete={removeShot}
          onMove={(index, shot) => setShots((all) => all.map((s, i) => (i === index ? shot : s)))}
        />
        <p className="hint centred">
          {selected === null
            ? text.editor.tapHint
            : text.editor.dragHint}
        </p>
      </div>

      <div className="editor-panel">
        <div className="score-line">
          <p className="hero-number">{stats.totalRings}<small>{formatNumber(stats.totalDecimal, 1)} {text.common.inDecimals}</small></p>
          <div className="stepper">
            <span>{text.editor.shotsFired}</span>
            <div>
              <button className="icon-button" aria-label={text.editor.oneLess} disabled={fired <= 1} onClick={() => setChosenFired(fired - 1)}><Icon name="minus" /></button>
              <output>{fired}</output>
              <button className="icon-button" aria-label={text.editor.oneMore} onClick={() => setChosenFired(fired + 1)}><Icon name="plus" /></button>
            </div>
          </div>
        </div>

        <ul className="shot-chips" aria-label={text.common.shots}>
          {shots.map((_, i) => (
            <li key={i}>
              <button
                className={`chip${isCloseCall(scores[i].distanceToLineMm, type) ? " close-call" : ""}`}
                aria-pressed={i === selected} onClick={() => setSelected(i === selected ? null : i)}
              >
                {formatNumber(scores[i].decimal, 1)}{scores[i].innerTen && "★"}
              </button>
            </li>
          ))}
        </ul>
        {selected !== null && (
          <button className="button danger" onClick={() => removeShot(selected)}>
            <Icon name="trash" size={20} /> {text.editor.removeShot(formatNumber(scores[selected]?.decimal ?? 0, 1))}
          </button>
        )}

        {!existing && <CallNotice targetTypeId={type.id} found={shots.length} />}{/* coach */}
        {misses > 0 && (
          <p className="notice">
            <strong>{text.editor.missingTitle(shots.length, fired)}</strong> {text.editor.missingHint}
          </p>
        )}
        {extra > 0 && <p className="notice"><strong>{text.editor.extraTitle(shots.length, fired)}</strong> {text.editor.extraHint(shots.length)}</p>}
        {closeCalls > 0 && <p className="hint">{text.editor.closeCalls}</p>}

        <details className="more">
          <summary>{text.editor.moreOptions}</summary>
          <label className="field">
            <span>{text.editor.serialNumber}</span>
            <input value={serialNumber} inputMode="numeric" maxLength={20} placeholder={text.editor.optional} onChange={(e) => setSerialNumber(e.target.value)} />
          </label>
          {isKnownNumber(serialNumber, existing?.id, trainings) && (
            <p className="notice">{text.editor.knownNumber}</p>
          )}
          {photo && <button className="button" onClick={rotate}><Icon name="rotate" size={20} /> {text.editor.turnPhoto}</button>}
          {existing && <button className="button danger" onClick={() => setQuestion("delete")}><Icon name="trash" size={20} /> {text.editor.deleteTarget}</button>}
        </details>
      </div>

      <footer className="save-bar">
        {error && <p className="notice" role="alert">{error}</p>}
        <button className="button primary large" disabled={isBusy || shots.length + misses === 0} onClick={save}>
          {misses > 0 ? text.editor.saveWithMisses(misses) : extra > 0 ? text.editor.saveAs(shots.length) : text.editor.save}
        </button>
      </footer>

      {question === "discard" && (
        <Sheet title={text.editor.leaveTitle} onClose={() => setQuestion(null)}>
          <button className="button danger large" onClick={goBack}>{text.editor.discard}</button>
          <button className="button" onClick={() => setQuestion(null)}>{text.editor.keepEditing}</button>
        </Sheet>
      )}
      {question === "delete" && existing && (
        <Sheet title={text.editor.deleteTitle} onClose={() => setQuestion(null)}>
          <p>{text.editor.deleteHint}</p>
          <button className="button danger large" onClick={async () => { await deleteTarget(existing); goBack(); }}>{text.editor.deleteTarget}</button>
          <button className="button" onClick={() => setQuestion(null)}>{text.common.keepIt}</button>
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
