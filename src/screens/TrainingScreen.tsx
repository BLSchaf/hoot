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

interface Props {
  training: TrainingWithTargets | undefined;
  onAddTarget: (training: TrainingWithTargets) => void;
}

export function TrainingScreen({ training, onAddTarget }: Props) {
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
        <button className="icon-button" onClick={goBack} aria-label="Back"><Icon name="back" /></button>
        <h1>{formatDay(training.date, true)}</h1>
        <button className="icon-button" onClick={() => setIsEditing(true)} aria-label="Edit training"><Icon name="edit" /></button>
      </header>
      <p className="subtitle">
        {type.name}{gun && ` · ${gun.name}`}{training.isExample && " · example data"}
      </p>
      {training.notes && <p className="notes">{training.notes}</p>}

      <div className="training-layout">
        <section className="card overview">
          <ShotsPicture type={type} shots={allShots} showCentre label={`All ${allShots.length} shots of this training`} />
          <dl className="figures">
            <div><dt>Rings per shot</dt><dd>{stats.averageRing.toFixed(2)}</dd></div>
            <div><dt>In decimals</dt><dd>{stats.averageDecimal.toFixed(2)}</dd></div>
            <div><dt>Shots</dt><dd>{stats.shotCount}</dd></div>
            <div><dt>Inner tens</dt><dd>{stats.innerTens}</dd></div>
            <div><dt>Average distance from group centre</dt><dd>{stats.meanRadiusMm.toFixed(1)} mm</dd></div>
            <div><dt>Widest two shots</dt><dd>{stats.extremeSpreadMm.toFixed(1)} mm</dd></div>
          </dl>
        </section>
        <div>
          <section className="owl-card compact">
            <Owl mood={advice.mood} size={84} />
            <div className="speech"><p>{advice.text}</p></div>
          </section>
          <h2>Targets</h2>
          <ul className="target-grid">
            {training.targets.map((target, i) => {
              const own = calculateStats([target], type);
              return (
                <li key={target.id}>
                  <button className="target-card" onClick={() => goTo(`/target/${target.id}`)}>
                    <ShotsPicture type={type} shots={target.shots} label={`Target ${i + 1}`} />
                    <span><strong>{own.totalRings}</strong><small>{own.totalDecimal.toFixed(1)}</small></span>
                  </button>
                </li>
              );
            })}
            <li>
              <button className="target-card add" onClick={() => onAddTarget(training)}>
                <Icon name="plus" size={32} />Add target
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
    const count = training.targets.length;
    return (
      <Sheet title="Delete this training?" onClose={() => setAskDelete(false)}>
        <p>{count} {count === 1 ? "target" : "targets"} with all shots and photos will be gone for good.</p>
        <button className="button danger large" onClick={() => deleteTraining(training.id)}>Delete training</button>
        <button className="button" onClick={() => setAskDelete(false)}>Keep it</button>
      </Sheet>
    );
  }
  return (
    <Sheet title="Edit training" onClose={onClose}>
      <div className="field-row">
        <label className="field"><span>Date</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="field">
          <span>Gun</span>
          <select value={gunId} onChange={(e) => setGunId(e.target.value)}>
            <option value="">Not set</option>
            {guns.map((gun) => <option key={gun.id} value={gun.id}>{gun.name}</option>)}
          </select>
        </label>
      </div>
      <label className="field">
        <span>Notes</span>
        <textarea rows={3} value={notes} placeholder="What did you work on? How did it feel?" onChange={(e) => setNotes(e.target.value)} />
      </label>
      <button className="button primary large" onClick={save}>Save</button>
      <button className="button quiet danger" onClick={() => setAskDelete(true)}><Icon name="trash" size={20} /> Delete training</button>
    </Sheet>
  );
}
