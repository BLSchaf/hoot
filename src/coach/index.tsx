import { useState } from "react";
import type { TrainingWithTargets } from "../data/types.ts";
import type { Shot } from "../scoring/score.ts";
import type { TargetType } from "../scoring/targets.ts";
import { AIR_PISTOL_10M, targetTypeById } from "../scoring/targets.ts";
import { pictureWidthMm } from "../scoring/size.ts";
import { Icon } from "../components/Icon.tsx";
import { Segmented } from "../components/Segmented.tsx";
import { ShotEditor } from "../components/ShotEditor.tsx";
import { TargetFace } from "../components/TargetFace.tsx";
import { Owl } from "../owl/Owl.tsx";
import { formatNumber } from "../language/language.ts";
import { investigate } from "./detect.ts";
import { compareCalls, compareFocus, hitsOf, type Measure } from "./progress.ts";
import { EXERCISES, type ExerciseId } from "./knowledge.ts";
import { calledShots, remember, useMemory } from "./memory.ts";
import { CoachDialog, CoachSheet, type Page } from "./CoachSheet.tsx";
import { coachText } from "./texts/index.ts";
import "./coach.css";

export { callsForTarget, forgetCalls } from "./memory.ts";

/**
 * Hoot as a coach. This folder is an extra: the rest of the app only uses the
 * parts below, on the lines marked with "coach". README.md says how to take it
 * out again.
 */

const RECENT_TRAININGS = 5;

/** This training and the ones before it, with the same discipline and gun. Oldest first. */
function recentTrainings(training: TrainingWithTargets, all: TrainingWithTargets[]): TrainingWithTargets[] {
  return all
    .filter((t) => t.targetTypeId === training.targetTypeId && t.gunId === training.gunId && !t.isExample === !training.isExample)
    .filter((t) => t.date < training.date || (t.date === training.date && t.createdAt <= training.createdAt))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    .slice(0, RECENT_TRAININGS)
    .reverse();
}

/** The lead inside the owl's speech bubble. Shows nothing if there is none. */
export function CoachHint({ trainings, type, training }: {
  trainings: TrainingWithTargets[]; type: TargetType;
  /** Set to look at the days around one training only. */
  training?: TrainingWithTargets;
}) {
  const { isOn } = useMemory();
  const [page, setPage] = useState<Page | null>(null);
  if (!isOn) return null;
  const used = training ? recentTrainings(training, trainings) : trainings;
  const [finding] = investigate(used.map(hitsOf), type);
  if (!finding) return null;
  const words = coachText();
  const name = words.patterns[finding.pattern];
  return (
    <>
      <p>{finding.isConfirmed ? words.hint.confirmed(name, finding.agreeing, finding.trainings) : words.hint.first(name)}</p>
      {finding.isConfirmed && (
        <button
          className="button small"
          onClick={() => setPage({ name: "case", pattern: finding.pattern, found: { finding, shots: used.flatMap(hitsOf) } })}
        >
          {words.hint.open}
        </button>
      )}
      {page && <CoachSheet start={page} type={type} training={training} onClose={() => setPage(null)} />}
    </>
  );
}

/** Focus, notebook and called shots of one training. */
export function CoachTraining({ training }: { training: TrainingWithTargets }) {
  const { isOn } = useMemory();
  const [page, setPage] = useState<Page | null>(null);
  if (!isOn) return null;
  const words = coachText();
  const type = targetTypeById(training.targetTypeId);
  const focus = nameOf(training.focus);
  return (
    <>
      <div className="button-row">
        <button className="button" onClick={() => setPage({ name: "focus" })}>{focus ? words.focus.label(focus) : words.focus.none}</button>
        <button className="button" onClick={() => setPage({ name: "notebook" })}>{words.notebook.open}</button>
      </div>
      <CalledAndHit trainings={[training]} type={type} />
      {page && <CoachSheet start={page} type={type} training={training} onClose={() => setPage(null)} />}
    </>
  );
}

/** For the analysis: the lead of the chosen period, called shots, effect of each focus. */
export function CoachAnalysis({ trainings, type, single, all }: {
  trainings: TrainingWithTargets[]; type: TargetType;
  /** Set if only one training is shown. The lead then also uses the ones before it, as on its own page. */
  single: TrainingWithTargets | null; all: TrainingWithTargets[];
}) {
  const { isOn } = useMemory();
  if (!isOn) return null;
  const hasLead = investigate((single ? recentTrainings(single, all) : trainings).map(hitsOf), type).length > 0;
  const focuses = single ? [] : [...new Set(trainings.map((t) => t.focus))].filter((focus) => nameOf(focus) !== null);
  return (
    <>
      {hasLead && (
        <section className="owl-card compact">
          <Owl mood="think" size={84} />
          <div className="speech"><CoachHint trainings={single ? all : trainings} type={type} training={single ?? undefined} /></div>
        </section>
      )}
      <CalledAndHit trainings={trainings} type={type} />
      {focuses.map((focus) => <FocusCard key={focus} focus={focus!} trainings={trainings} type={type} />)}
    </>
  );
}

const nameOf = (focus: string | undefined) =>
  (focus && focus in EXERCISES ? coachText().exercises[focus as ExerciseId].title : null);

function FocusCard({ focus, trainings, type }: { focus: string; trainings: TrainingWithTargets[]; type: TargetType }) {
  const words = coachText().focus;
  const report = compareFocus(trainings, focus, type);
  const row = (name: string, measure: Measure, digits: number) => (
    <tr>
      <td>{name}</td><td>{formatNumber(measure.before, digits)}</td><td>{formatNumber(measure.after, digits)}</td>
      <td className={`coach-${measure.verdict}`}>{words.verdicts[measure.verdict]}</td>
    </tr>
  );
  return (
    <section className="card chart-card">
      <h3>{words.helped(nameOf(focus)!)}</h3>
      {!report.isReady ? <p>{words.collecting(report.trainingsBefore, report.trainingsAfter)}</p> : (
        <>
          <table className="coach-table">
            <thead><tr><th /><th>{words.before}</th><th>{words.with}</th><th>{words.result}</th></tr></thead>
            <tbody>
              {row(words.score, report.score, 2)}
              {row(words.offset, report.offset, 1)}
              {row(words.spread, report.spread, 1)}
            </tbody>
          </table>
          <p className="hint">{words.compared(report.trainingsBefore, report.trainingsAfter)} {words.caution}</p>
        </>
      )}
    </section>
  );
}

function CalledAndHit({ trainings, type }: { trainings: TrainingWithTargets[]; type: TargetType }) {
  const report = compareCalls(trainings.flatMap((t) => t.targets), type);
  if (!report) return null;
  const texts = coachText();
  const words = texts.calls;
  const width = pictureWidthMm(type);
  const radius = type.calibreMm / 2;
  const distance = formatNumber(Math.hypot(report.difference.x, report.difference.y), 1);
  return (
    <section className="card chart-card">
      <h3>{words.report}</h3>
      <svg className="target" viewBox={`${-width / 2} ${-width / 2} ${width} ${width}`} role="img" aria-label={words.picture}>
        <rect x={-width / 2} y={-width / 2} width={width} height={width} fill="var(--target-paper)" />
        <TargetFace type={type} />
        {report.hits.map((s, i) => <circle key={i} cx={s.x} cy={-s.y} r={radius} fill="var(--shot)" stroke="#fff" strokeWidth={radius * 0.16} />)}
        {report.calls.map((s, i) => (
          <g key={i} fill="none">
            <circle cx={s.x} cy={-s.y} r={radius * 1.15} stroke="#141f42" strokeWidth={radius * 0.55} />
            <circle cx={s.x} cy={-s.y} r={radius * 1.15} stroke="var(--gold)" strokeWidth={radius * 0.3} />
          </g>
        ))}
      </svg>
      <p className="legend">
        <span><i className="coach-called" />{words.called}</span><span><i className="coach-hit" />{words.hit}</span>
      </p>
      <p>{words.verdicts[report.verdict](distance, texts.patterns[report.direction])}</p>
    </section>
  );
}

/** In the scan menu: note where each shot probably went, before scanning. */
export function CallShotsButton({ targetTypeId }: { targetTypeId: string }) {
  const memory = useMemory();
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  if (!memory.isOn) return null;
  const words = coachText().calls;
  const shots = calledShots(memory, targetTypeId);
  const save = (list: Shot[]) => remember({ calls: list.length ? { targetTypeId, shots: list } : null, useCalls: true });
  const close = () => { setSelected(null); setIsOpen(false); };
  return (
    <>
      <button className="button" onClick={() => setIsOpen(true)}>
        <Icon name="edit" size={20} /> {shots.length ? words.continue(shots.length) : words.button}
      </button>
      {isOpen && (
        <CoachDialog title={words.title} onClose={close}>
          <p className="hint">{words.how}</p>
          <ShotEditor
            type={targetTypeById(targetTypeId)} photoUrl={null} shots={shots} selected={selected} onSelect={setSelected}
            onAdd={(shot) => save([...shots, shot])} onMoveStart={() => {}}
            onMove={(index, shot) => save(shots.map((s, i) => (i === index ? shot : s)))}
            onDelete={(index) => { setSelected(null); save(shots.filter((_, i) => i !== index)); }}
          />
          <div className="button-row">
            <button className="button" disabled={shots.length === 0} onClick={() => { setSelected(null); save(shots.slice(0, -1)); }}>{words.undo}</button>
            <button className="button danger" disabled={shots.length === 0} onClick={() => { setSelected(null); save([]); }}>{words.clear}</button>
          </div>
          <button className="button primary large" onClick={close}>{words.done(shots.length)}</button>
        </CoachDialog>
      )}
    </>
  );
}

/** In the editor of a new target: do the called shots belong to it? */
export function CallNotice({ targetTypeId, found }: { targetTypeId: string; found: number }) {
  const memory = useMemory();
  const count = calledShots(memory, targetTypeId).length;
  if (count === 0) return null;
  const words = coachText().calls;
  return (
    <div className="notice">
      <label className="coach-check">
        <input type="checkbox" checked={memory.useCalls} onChange={(e) => remember({ useCalls: e.target.checked })} />
        <span>{words.belongs(count)}</span>
      </label>
      {memory.useCalls && count !== found && <p>{words.mismatch(count, found)}</p>}
    </div>
  );
}

export function CoachSettings() {
  const { isOn, hand } = useMemory();
  const [showNotebook, setShowNotebook] = useState(false);
  const texts = coachText();
  const words = texts.settings;
  return (
    <>
      <h3>{words.title}</h3>
      <div className="field">
        <span>{words.show}</span>
        <Segmented
          label={words.show} value={isOn ? "on" : "off"} onChange={(value) => remember({ isOn: value === "on" })}
          options={[{ value: "on", label: words.on }, { value: "off", label: words.off }]}
        />
      </div>
      <p className="hint">{words.onHint}</p>
      {isOn && (
        <>
          <div className="field">
            <span>{words.hand}</span>
            <Segmented
              label={words.hand} value={hand} onChange={(value) => remember({ hand: value })}
              options={[{ value: "right", label: words.right }, { value: "left", label: words.left }]}
            />
          </div>
          <button className="button" onClick={() => setShowNotebook(true)}>{texts.notebook.open}</button>
        </>
      )}
      {showNotebook && <CoachSheet start={{ name: "notebook" }} type={AIR_PISTOL_10M} onClose={() => setShowNotebook(false)} />}
    </>
  );
}
