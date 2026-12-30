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
import { SettingsSheet } from "./SettingsSheet.tsx";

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
        <h1>Hello{settings.shooterName ? `, ${settings.shooterName}` : ""}!</h1>
        <button className="icon-button" onClick={() => setShowSettings(true)} aria-label="Settings"><Icon name="settings" /></button>
      </header>

      <section className="owl-card">
        <Owl mood={advice.mood} size={124} />
        <div className="speech">
          <p>{advice.text}</p>
          {advice.action === "backup" && (
            <button className="button small" onClick={downloadBackup}><Icon name="download" size={18} /> Back up now</button>
          )}
        </div>
      </section>

      {trainings.length === 0 ? (
        <section className="empty">
          <h2>Your first target</h2>
          <p>Tap <strong>Scan</strong> and photograph a target. The scores, trainings and charts follow by themselves.</p>
          <button className="button" onClick={addExamples}>Look around with example data</button>
        </section>
      ) : (
        <>
          <Records trainings={ownTrainings.length > 0 ? ownTrainings : trainings} />
          <h2>Trainings</h2>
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
            <button className="button" onClick={() => setVisible(visible + PAGE)}>Show older trainings</button>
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
      <div><strong>{thisMonth.length}</strong><span>{thisMonth.length === 1 ? "training" : "trainings"} and {shotsThisMonth} shots this month</span></div>
      <div><strong>{tens.length ? Math.max(...tens) : "–"}</strong><span>best target with 10 shots</span></div>
      <div><strong>{Math.max(...averages).toFixed(1)}</strong><span>best training, rings per shot</span></div>
    </section>
  );
}

function TrainingRow({ training }: { training: TrainingWithTargets }) {
  const type = targetTypeById(training.targetTypeId);
  const stats = calculateStats(training.targets, type);
  const count = training.targets.length;
  return (
    <button className="training-row" onClick={() => goTo(`/training/${training.id}`)}>
      <ShotsPicture type={type} shots={training.targets.flatMap((t) => t.shots)} label="" />
      <span className="training-row-text">
        <strong>{formatDay(training.date)}</strong>
        <span>{type.shortName} · {count} {count === 1 ? "target" : "targets"}{training.isExample && " · example"}</span>
      </span>
      <span className="training-row-score"><strong>{stats.averageRing.toFixed(1)}</strong><span>per shot</span></span>
    </button>
  );
}

function monthName(day: string): string {
  return parseDay(day).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}
