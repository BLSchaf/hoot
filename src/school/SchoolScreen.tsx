import { useEffect, useRef, useState } from "react";
import { goBack, goTo } from "../router.ts";
import { Confetti } from "../components/Confetti.tsx";
import { Icon } from "../components/Icon.tsx";
import { Owl } from "../owl/Owl.tsx";
import { finishedLessons, finishLesson, LESSONS, SOURCES, type LessonId } from "./lessons.ts";
import { LessonPicture } from "./pictures.tsx";
import { schoolText } from "./texts/index.ts";
import "./school.css";

/** Hoot's shooting school: the overview, or one lesson of the tutorial. */
export function SchoolScreen({ lesson }: { lesson: string | null }) {
  const index = LESSONS.findIndex((l) => l.id === lesson);
  return index < 0 ? <Overview /> : <Lesson key={index} index={index} />;
}

/** The way in: a button for Hoot's speech bubble on the home screen. */
export function SchoolButton() {
  const words = schoolText().open;
  const done = finishedLessons().length;
  return (
    <button className="button small" onClick={() => goTo("/school")}>
      <Icon name="school" size={20} />
      {done === 0 ? words.start : done < LESSONS.length ? words.goOn(done, LESSONS.length) : words.done}
    </button>
  );
}

function Overview() {
  const words = schoolText();
  const done = finishedLessons();
  const nextLesson = LESSONS.find((l) => !done.includes(l.id));
  const isFinished = !nextLesson;
  return (
    <>
      <header className="top-bar">
        <button className="icon-button" onClick={() => goTo("/")} aria-label={words.back}><Icon name="back" /></button>
        <h1>{words.title}</h1>
        <span className="school-space" />
      </header>

      <section className="owl-card">
        <Owl mood={isFinished ? "cheer" : "happy"} size={110} />
        <div className="speech"><p>{isFinished ? words.finished : done.length > 0 ? words.welcomeBack : words.welcome}</p></div>
      </section>

      <button className="button primary large" onClick={() => goTo(`/school/${(nextLesson ?? LESSONS[0]).id}`)}>
        {isFinished ? words.again : done.length > 0 ? words.goOn : words.begin} <Icon name="next" size={20} />
      </button>

      <details className="card school-sheet">
        <summary>{words.cheatSheet}</summary>
        <p className="hint">{words.cheatSheetHint}</p>
        <ol className="school-points">{words.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      </details>

      <section>
        <h2>{words.lessons}</h2>
        <p className="hint">{words.progress(done.length, LESSONS.length)}</p>
      </section>
      <ol className="school-list">
        {LESSONS.map(({ id }, i) => {
          const isDone = done.includes(id);
          return (
            <li key={id}>
              <button onClick={() => goTo(`/school/${id}`)} aria-label={`${i + 1}. ${words.lesson[id].title}${isDone ? `, ${words.isDone}` : ""}`}>
                <span className={isDone ? "school-number done" : "school-number"}>{isDone ? <Icon name="check" size={20} /> : i + 1}</span>
                <strong>{words.lesson[id].title}</strong>
                <Icon name="next" size={20} />
              </button>
            </li>
          );
        })}
      </ol>
      <p className="hint">{words.scope}</p>
    </>
  );
}

function Lesson({ index }: { index: number }) {
  const { id, rightAnswer, sources } = LESSONS[index];
  const words = schoolText();
  const lesson = words.lesson[id];
  const isLast = index === LESSONS.length - 1;
  const [celebrates, setCelebrates] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  // Screen readers continue at the new lesson, not at the old button.
  useEffect(() => title.current?.focus({ preventScroll: true }), []);

  // Replaces the address: the back button of the phone leads to the overview.
  const open = (next: LessonId) => goTo(`/school/${next}`, true);
  function goOn() {
    finishLesson(id);
    if (!isLast) open(LESSONS[index + 1].id);
    else setCelebrates(true);
  }

  if (celebrates) return <Celebration />;
  return (
    <>
      <header className="top-bar">
        <button className="icon-button" onClick={goBack} aria-label={words.title}><Icon name="close" /></button>
        <div
          className="school-progress" role="progressbar" aria-label={words.lessonNumber(index + 1, LESSONS.length)}
          aria-valuemin={1} aria-valuemax={LESSONS.length} aria-valuenow={index + 1}
        >
          <i style={{ width: `${(100 * (index + 1)) / LESSONS.length}%` }} />
        </div>
        <span className="school-count">{index + 1}/{LESSONS.length}</span>
      </header>
      <h1 ref={title} tabIndex={-1} className="school-title">{lesson.title}</h1>

      <LessonPicture id={id} />
      <section className="owl-card compact">
        <Owl size={78} />
        <div className="speech"><p>{lesson.hoot}</p></div>
      </section>
      <ol className="school-points">{lesson.points.map((point) => <li key={point}>{point}</li>)}</ol>

      <details className="card school-sheet">
        <summary>{words.more}</summary>
        <ul className="school-more">{lesson.more.map((paragraph) => <li key={paragraph}>{paragraph}</li>)}</ul>
        <h3>{words.sources}</h3>
        <ul className="school-sources">
          {sources.map((s) => <li key={s}><a href={SOURCES[s].url} target="_blank" rel="noreferrer">{SOURCES[s].title}</a></li>)}
        </ul>
      </details>

      <Quiz {...lesson.quiz} rightAnswer={rightAnswer} />

      <div className="save-bar school-bar">
        <button className="button large" disabled={index === 0} onClick={() => open(LESSONS[index - 1].id)}>{words.back}</button>
        <button className="button primary large" onClick={goOn}>
          {isLast ? words.finish : words.next} <Icon name={isLast ? "check" : "next"} size={20} />
        </button>
      </div>
    </>
  );
}

function Quiz({ question, answers, because, rightAnswer }: {
  question: string; answers: string[]; because: string; rightAnswer: number;
}) {
  const words = schoolText();
  const [picked, setPicked] = useState<number | null>(null);
  const isRight = picked === rightAnswer;
  return (
    <section className="card school-quiz">
      <h2>{words.quiz}</h2>
      <p>{question}</p>
      {answers.map((answer, i) => (
        <button
          key={answer} className="button" aria-pressed={picked === i} onClick={() => setPicked(i)}
          data-result={picked === i ? (isRight ? "right" : "wrong") : undefined}
        >
          {answer} {picked === i && <Icon name={isRight ? "check" : "close"} size={20} />}
        </button>
      ))}
      <p aria-live="polite">
        {picked !== null && <><strong>{isRight ? words.right : words.wrong}</strong> {isRight && because}</>}
      </p>
    </section>
  );
}

function Celebration() {
  const words = schoolText();
  return (
    <>
      <Confetti />
      <section className="full-message">
        <Owl mood="cheer" size={170} />
        <h1>{words.finished}</h1>
      </section>
      <section className="card school-sheet">
        <h2>{words.cheatSheet}</h2>
        <p className="hint">{words.cheatSheetHint}</p>
        <ol className="school-points">{words.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      </section>
      <div className="save-bar">
        <button className="button primary large" onClick={goBack}>{words.finish}</button>
      </div>
    </>
  );
}
