import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { TrainingWithTargets } from "../data/types.ts";
import { db } from "../data/database.ts";
import type { Shot } from "../scoring/score.ts";
import type { TargetType } from "../scoring/targets.ts";
import { Sheet } from "../components/Sheet.tsx";
import { ShotsPicture } from "../components/ShotsPicture.tsx";
import { Icon } from "../components/Icon.tsx";
import { Owl, type OwlMood } from "../owl/Owl.tsx";
import { describeOffset } from "../stats/stats.ts";
import type { Finding, Pattern } from "./detect.ts";
import {
  caseFor, EXERCISES, EXERCISE_IDS, exampleShots, isRifle, PATTERNS, SOURCES, sourcesFor,
  type ExerciseId, type SourceId,
} from "./knowledge.ts";
import { useMemory } from "./memory.ts";
import { coachText } from "./texts/index.ts";

/** What the sheet shows. From every page the shooter can go back. */
export type Page =
  | { name: "notebook" }
  | { name: "focus" }
  | { name: "case"; pattern: Pattern; found?: { finding: Finding; shots: Shot[] } }
  | { name: "exercise"; id: ExerciseId };

interface Props {
  start: Page;
  type: TargetType;
  /** Set if an exercise can be made the focus of a training. */
  training?: TrainingWithTargets;
  onClose: () => void;
}

export function CoachSheet({ start, type, training, onClose }: Props) {
  const [pages, setPages] = useState<Page[]>([start]);
  const page = pages[pages.length - 1];
  const words = coachText();
  const open = (next: Page) => setPages([...pages, next]);
  const title = page.name === "notebook" ? words.notebook.title
    : page.name === "focus" ? words.focus.title
    : page.name === "case" ? words.case.title(words.patterns[page.pattern])
    : words.exercises[page.id].title;

  return (
    <CoachDialog key={pages.length} title={title} onClose={onClose}>
      {pages.length > 1 && (
        <button className="button quiet small coach-back" onClick={() => setPages(pages.slice(0, -1))}>
          <Icon name="back" size={20} /> {words.back}
        </button>
      )}
      {page.name === "notebook" && <Notebook type={type} onOpen={open} />}
      {page.name === "focus" && <FocusPage training={training!} onOpen={open} onClose={onClose} />}
      {page.name === "case" && <CasePage {...page} type={type} onOpen={open} />}
      {page.name === "exercise" && <ExercisePage id={page.id} training={training} onClose={onClose} />}
    </CoachDialog>
  );
}

/** Outside of the speech bubble, so that it keeps its own colours. */
export function CoachDialog(props: { title: string; onClose: () => void; children: ReactNode }) {
  return createPortal(<Sheet {...props} />, document.body);
}

function Hoot({ mood = "happy", children }: { mood?: OwlMood; children: ReactNode }) {
  return (
    <section className="owl-card compact">
      <Owl mood={mood} size={72} />
      <div className="speech">{children}</div>
    </section>
  );
}

function Notebook({ type, onOpen }: { type: TargetType; onOpen: (page: Page) => void }) {
  const words = coachText();
  return (
    <>
      <Hoot><p>{words.notebook.intro}</p></Hoot>
      <h3>{words.notebook.patterns}</h3>
      <ul className="coach-patterns">
        {PATTERNS.map((pattern) => (
          <li key={pattern}>
            <button className="target-card" onClick={() => onOpen({ name: "case", pattern })}>
              <ShotsPicture type={type} shots={exampleShots(pattern, type)} label="" />
              <span>{words.patterns[pattern]}</span>
            </button>
          </li>
        ))}
      </ul>
      <h3>{words.notebook.exercises}</h3>
      <ExerciseList ids={EXERCISE_IDS} onOpen={onOpen} />
    </>
  );
}

function FocusPage({ training, onOpen, onClose }: {
  training: TrainingWithTargets; onOpen: (page: Page) => void; onClose: () => void;
}) {
  const words = coachText();
  return (
    <>
      <Hoot mood="think"><p>{words.focus.choose} {words.focus.hint}</p></Hoot>
      <ExerciseList ids={EXERCISE_IDS} chosen={training.focus} onOpen={onOpen} />
      {training.focus && (
        <button className="button quiet" onClick={() => { void setFocus(training, undefined); onClose(); }}>{words.focus.remove}</button>
      )}
    </>
  );
}

function ExerciseList({ ids, chosen, onOpen }: { ids: ExerciseId[]; chosen?: string; onOpen: (page: Page) => void }) {
  const words = coachText();
  return (
    <ul className="coach-exercises">
      {ids.map((id) => (
        <li key={id}>
          <button aria-current={id === chosen || undefined} onClick={() => onOpen({ name: "exercise", id })}>
            <span><strong>{words.exercises[id].title}</strong>{words.exercises[id].goal}</span>
            <Icon name="next" size={20} />
          </button>
        </li>
      ))}
    </ul>
  );
}

function CasePage({ pattern, found, type, onOpen }: Extract<Page, { name: "case" }> & {
  type: TargetType; onOpen: (page: Page) => void;
}) {
  const { hand } = useMemory();
  const words = coachText();
  const { causes, exercises } = caseFor(pattern, type, hand);
  // For pictures without a side, the words are not used.
  const hit = /left/i.test(pattern) ? words.sides.left : words.sides.right;
  const hasSide = /right|left|high|low/i.test(pattern);
  return (
    <>
      <div className="coach-picture">
        <ShotsPicture type={type} shots={found?.shots ?? exampleShots(pattern, type)} showCentre label={words.patterns[pattern]} />
        {!found && <span>{words.case.examplePicture}</span>}
      </div>
      <Hoot mood="think">
        <p>
          {found ? words.case.seen(found.finding.shotCount, offsetWords(found.finding, found.shots)) : words.case.exampleSeen}
          {found && !found.finding.isConfirmed && ` ${words.case.first}`}
        </p>
      </Hoot>
      <h3>{words.case.suspects}</h3>
      <ol className="coach-causes">
        {causes.map((id) => {
          const cause = words.causes[id](hit);
          return (
            <li key={id}>
              <strong>{cause.title}</strong>
              <p>{cause.why}</p>
              <p className="coach-example"><b>{words.case.example}</b> {cause.example}</p>
            </li>
          );
        })}
      </ol>
      <h3>{words.case.test}</h3>
      <ExerciseList ids={exercises} onOpen={onOpen} />
      {hasSide && <p className="notice">{words.case.positive}</p>}
      <p className="hint">{hasSide && `${words.case.sights} `}{words.case.limits}{isRifle(type) && ` ${words.case.standing}`}</p>
      <Sources ids={hasSide ? [...sourcesFor(type), "gorgulu"] : sourcesFor(type)} />
    </>
  );
}

function offsetWords(finding: Finding, shots: Shot[]): string | null {
  if (!finding.direction) return null;
  const centre = {
    x: shots.reduce((sum, s) => sum + s.x, 0) / shots.length,
    y: shots.reduce((sum, s) => sum + s.y, 0) / shots.length,
  };
  return describeOffset(centre, finding.offsetMm / 3);
}

const WITHOUT_SHOT: ExerciseId[] = ["coin", "frontSight", "zeroPosition", "hold", "breathing"];

function ExercisePage({ id, training, onClose }: { id: ExerciseId; training?: TrainingWithTargets; onClose: () => void }) {
  const words = coachText();
  const exercise = words.exercises[id];
  return (
    <>
      <Hoot><p>{exercise.goal}</p></Hoot>
      <h3>{words.steps}</h3>
      <ol className="coach-steps">{exercise.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      {WITHOUT_SHOT.includes(id) && <p className="notice">{words.safety}</p>}
      <p className="coach-example"><b>{words.case.example}</b> {exercise.example}</p>
      {training && (training.focus === id
        ? <button className="button large" onClick={() => { void setFocus(training, undefined); onClose(); }}>{words.focus.remove}</button>
        : <button className="button primary large" onClick={() => { void setFocus(training, id); onClose(); }}>{words.focus.set}</button>)}
      <p className="hint"><b>{words.basis}:</b> {exercise.basis}</p>
      <Sources ids={EXERCISES[id]} />
    </>
  );
}

function Sources({ ids }: { ids: SourceId[] }) {
  return (
    <details className="more">
      <summary>{coachText().case.sources}</summary>
      <ul className="coach-sources">
        {ids.map((id) => (
          <li key={id}><a href={SOURCES[id].url} target="_blank" rel="noreferrer">{SOURCES[id].title}</a></li>
        ))}
      </ul>
    </details>
  );
}

async function setFocus(training: TrainingWithTargets, focus: ExerciseId | undefined): Promise<void> {
  await db.trainings.update(training.id, { focus });
}
