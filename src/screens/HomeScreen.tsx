import { useState } from "react";
import type { TrainingWithTargets } from "../data/types.ts";
import { toDay, useSettings } from "../data/database.ts";
import { downloadBackup } from "../data/backup.ts";
import { addExamples } from "../data/examples.ts";
import { targetTypeById } from "../scoring/targets.ts";
import { calculateStats } from "../stats/stats.ts";
import { formatDay, parseDay } from "../stats/filter.ts";
import { homeAdvice } from "../owl/advice.ts";
import { Owl } from "../owl/Owl.tsx";
import { goTo } from "../router.ts";
import { Icon } from "../components/Icon.tsx";
import { ShotsPicture } from "../components/ShotsPicture.tsx";
import { SchoolButton } from "../school/SchoolScreen.tsx";
import { SettingsSheet } from "./SettingsSheet.tsx";
import { formatNumber, locale, text } from "../language/language.ts";

const PAGE = 15;

export function HomeScreen({ trainings }: { trainings: TrainingWithTargets[] }) {
  const settings = useSettings();
  const [showSettings, setShowSettings] = useState(false);
  const [visible, setVisible] = useState(PAGE);
  const advice = homeAdvice(trainings, settings);
  // Invented scores must never show up as your records.
  const ownTrainings = trainings.filter((t) => !t.isExample);
  const shown = trainings.slice(0, visible);

  return (
    <>
      <header className="home-header">
        <h1>{text.home.hello(settings.shooterName)}</h1>
        <button className="icon-button" onClick={() => setShowSettings(true)} aria-label={text.settings.title}><Icon name="settings" /></button>
      </header>

      <section className="owl-card">
        <button className="owl-button" onClick={() => goTo("/school")} aria-label={text.home.openSchool}><Owl mood={advice.mood} size={124} /></button>
        <div className="speech">
          <p>{advice.text}</p>
          {advice.action === "backup" && (
            <button className="button small" onClick={downloadBackup}><Icon name="download" size={18} /> {text.home.backUpNow}</button>
          )}
          <SchoolButton />
        </div>
      </section>

      {trainings.length === 0 ? (
        <section className="empty">
          <h2>{text.home.firstTarget}</h2>
          <p>{text.home.firstTargetHint}</p>
          <button className="button" onClick={addExamples}>{text.home.lookAround}</button>
        </section>
      ) : (
        <>
          <Records trainings={ownTrainings.length > 0 ? ownTrainings : trainings} />
          <h2>{text.common.trainings}</h2>
          <ul className="training-list">
            {shown.map((training, i) => {
              const month = monthName(training.date);
              const isNewMonth = i === 0 || monthName(shown[i - 1].date) !== month;
              return (
                <li key={training.id}>
                  {isNewMonth && <h3>{month}</h3>}
                  <TrainingRow training={training} />
                </li>
              );
            })}
          </ul>
          {trainings.length > visible && (
            <button className="button" onClick={() => setVisible(visible + PAGE)}>{text.home.showOlder}</button>
          )}
        </>
      )}
      {showSettings && <SettingsSheet trainings={trainings} onClose={() => setShowSettings(false)} />}
    </>
  );
}

/** Numbers of the discipline that was shot last. */
function Records({ trainings }: { trainings: TrainingWithTargets[] }) {
  const type = targetTypeById(trainings[0].targetTypeId);
  const same = trainings.filter((t) => t.targetTypeId === type.id);
  const month = toDay(new Date()).slice(0, 7);
  const thisMonth = trainings.filter((t) => t.date.startsWith(month));
  const shotsThisMonth = thisMonth.flatMap((t) => t.targets).reduce((n, t) => n + t.shots.length + t.misses, 0);

  const tens = same
    .flatMap((t) => t.targets)
    .filter((t) => t.shots.length + t.misses === 10)
    .map((t) => calculateStats([t], type).totalRings);
  const averages = same.map((t) => calculateStats(t.targets, type).averageRing);

  return (
    <section className="records">
      <div><strong>{thisMonth.length}</strong><span>{text.home.thisMonth(thisMonth.length, shotsThisMonth)}</span></div>
      <div><strong>{tens.length ? Math.max(...tens) : "–"}</strong><span>{text.home.bestTarget}</span></div>
      <div><strong>{formatNumber(Math.max(...averages), 1)}</strong><span>{text.home.bestTraining}</span></div>
    </section>
  );
}

function TrainingRow({ training }: { training: TrainingWithTargets }) {
  const type = targetTypeById(training.targetTypeId);
  const stats = calculateStats(training.targets, type);
  return (
    <button className="training-row" onClick={() => goTo(`/training/${training.id}`)}>
      <ShotsPicture type={type} shots={training.targets.flatMap((t) => t.shots)} label="" />
      <span className="training-row-text">
        <strong>{formatDay(training.date)}</strong>
        <span>{text.disciplines[type.id].short} · {text.common.targets(training.targets.length)}{training.isExample && ` · ${text.home.example}`}</span>
      </span>
      <span className="training-row-score"><strong>{formatNumber(stats.averageRing, 1)}</strong><span>{text.home.perShot}</span></span>
    </button>
  );
}

function monthName(day: string): string {
  return parseDay(day).toLocaleDateString(locale, { month: "long", year: "numeric" });
}
