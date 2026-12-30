import { useEffect, useState } from "react";
import type { TrainingWithTargets } from "../data/types.ts";
import { db, deleteTraining, useGuns } from "../data/database.ts";
import { targetTypeById } from "../scoring/targets.ts";
import { calculateStats } from "../stats/stats.ts";
import { formatDay } from "../stats/filter.ts";
import { groupAdvice } from "../owl/advice.ts";
import { Owl } from "../owl/Owl.tsx";
import { goBack, goTo } from "../router.ts";
import { Icon } from "../components/Icon.tsx";
import { Sheet } from "../components/Sheet.tsx";
import { ShotsPicture } from "../components/ShotsPicture.tsx";
import { formatNumber, text } from "../language/language.ts";
import { CoachHint, CoachTraining } from "../coach/index.tsx"; // coach

interface Props {
  training: TrainingWithTargets | undefined;
  trainings: TrainingWithTargets[];
  onAddTarget: (training: TrainingWithTargets) => void;
}

export function TrainingScreen({ training, trainings, onAddTarget }: Props) {
  const guns = useGuns();
  const [isEditing, setIsEditing] = useState(false);
  useEffect(() => {
    if (!training) goTo("/", true);
  }, [training]);
  if (!training) return null;

  const type = targetTypeById(training.targetTypeId);
  const stats = calculateStats(training.targets, type);
  const advice = groupAdvice(stats, type);
  const gun = guns.find((g) => g.id === training.gunId);
  const allShots = training.targets.flatMap((t) => t.shots);

  return (
    <>
      <header className="top-bar">
        <button className="icon-button" onClick={goBack} aria-label={text.common.back}><Icon name="back" /></button>
        <h1>{formatDay(training.date, true)}</h1>
        <button className="icon-button" onClick={() => setIsEditing(true)} aria-label={text.training.edit}><Icon name="edit" /></button>
      </header>
      <p className="subtitle">
        {text.disciplines[type.id].name}{gun && ` · ${gun.name}`}{training.isExample && ` · ${text.common.exampleData}`}
      </p>
      {training.notes && <p className="notes">{training.notes}</p>}

      <div className="training-layout">
        <section className="card overview">
          <ShotsPicture type={type} shots={allShots} showCentre label={text.training.allShots(allShots.length)} />
          <dl className="figures">
            <div><dt>{text.training.ringsPerShot}</dt><dd>{formatNumber(stats.averageRing, 2)}</dd></div>
            <div><dt>{text.training.inDecimals}</dt><dd>{formatNumber(stats.averageDecimal, 2)}</dd></div>
            <div><dt>{text.common.shots}</dt><dd>{stats.shotCount}</dd></div>
            <div><dt>{text.training.innerTens}</dt><dd>{stats.innerTens}</dd></div>
            <div><dt>{text.training.meanRadius}</dt><dd>{formatNumber(stats.meanRadiusMm, 1)} mm</dd></div>
            <div><dt>{text.training.widestShots}</dt><dd>{formatNumber(stats.extremeSpreadMm, 1)} mm</dd></div>
          </dl>
          <button className="button" onClick={() => goTo(`/analysis?training=${training.id}`)}>
            <Icon name="chart" size={20} /> {text.training.analyse}
          </button>
        </section>
        <div>
          <section className="owl-card compact">
            <Owl mood={advice.mood} size={84} />
            <div className="speech">
              <p>{advice.text}</p>
              <CoachHint trainings={trainings} type={type} training={training} />{/* coach */}
            </div>
          </section>
          <CoachTraining training={training} />{/* coach */}
          <h2>{text.training.targets}</h2>
          <ul className="target-grid">
            {training.targets.map((target, i) => {
              const own = calculateStats([target], type);
              return (
                <li key={target.id}>
                  <button className="target-card" onClick={() => goTo(`/target/${target.id}`)}>
                    <ShotsPicture type={type} shots={target.shots} label={text.training.targetNumber(i + 1)} />
                    <span><strong>{own.totalRings}</strong><small>{formatNumber(own.totalDecimal, 1)}</small></span>
                  </button>
                </li>
              );
            })}
            <li>
              <button className="target-card add" onClick={() => onAddTarget(training)}>
                <Icon name="plus" size={32} />{text.training.addTarget}
              </button>
            </li>
          </ul>
        </div>
      </div>
      {isEditing && <EditTrainingSheet training={training} onClose={() => setIsEditing(false)} />}
    </>
  );
}

function EditTrainingSheet({ training, onClose }: { training: TrainingWithTargets; onClose: () => void }) {
  const guns = useGuns();
  const [date, setDate] = useState(training.date);
  const [gunId, setGunId] = useState(training.gunId ?? "");
  const [notes, setNotes] = useState(training.notes);
  const [askDelete, setAskDelete] = useState(false);

  const save = async () => {
    await db.trainings.update(training.id, { date: date || training.date, gunId: gunId || null, notes: notes.trim() });
    onClose();
  };

  if (askDelete) {
    return (
      <Sheet title={text.training.deleteTitle} onClose={() => setAskDelete(false)}>
        <p>{text.training.deleteHint(training.targets.length)}</p>
        <button className="button danger large" onClick={() => deleteTraining(training.id)}>{text.training.delete}</button>
        <button className="button" onClick={() => setAskDelete(false)}>{text.common.keepIt}</button>
      </Sheet>
    );
  }
  return (
    <Sheet title={text.training.edit} onClose={onClose}>
      <div className="field-row">
        <label className="field"><span>{text.common.date}</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="field">
          <span>{text.common.gun}</span>
          <select value={gunId} onChange={(e) => setGunId(e.target.value)}>
            <option value="">{text.common.notSet}</option>
            {guns.map((gun) => <option key={gun.id} value={gun.id}>{gun.name}</option>)}
          </select>
        </label>
      </div>
      <label className="field">
        <span>{text.training.notes}</span>
        <textarea rows={3} value={notes} placeholder={text.training.notesHint} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <button className="button primary large" onClick={save}>{text.common.save}</button>
      <button className="button quiet danger" onClick={() => setAskDelete(true)}><Icon name="trash" size={20} /> {text.training.delete}</button>
    </Sheet>
  );
}
