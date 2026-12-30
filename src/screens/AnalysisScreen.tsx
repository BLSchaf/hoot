import { useEffect, useMemo, useState } from "react";
import type { TrainingWithTargets } from "../data/types.ts";
import { toDay, useGuns } from "../data/database.ts";
import { TARGET_TYPES, targetTypeById, type TargetType } from "../scoring/targets.ts";
import { calculateStats, describeOffset, type Stats } from "../stats/stats.ts";
import {
  applyFilter, formatDay, monthlyActivity, targetBuckets, toBuckets, trend, type Bucket, type Filter, type GroupBy, type Period,
} from "../stats/filter.ts";
import { barOptions, lineOptions } from "../stats/charts.ts";
import { clearOffset } from "../owl/advice.ts";
import { Owl } from "../owl/Owl.tsx";
import { ChartCard } from "../components/Chart.tsx";
import { Icon } from "../components/Icon.tsx";
import { Segmented } from "../components/Segmented.tsx";
import { Sheet } from "../components/Sheet.tsx";
import { AimMap } from "../components/AimMap.tsx";
import { goTo } from "../router.ts";
import { formatNumber, text } from "../language/language.ts";
import { CoachAnalysis } from "../coach/index.tsx"; // coach

type Topic = "score" | "aim" | "group" | "activity";

const TOPICS: Topic[] = ["score", "aim", "group", "activity"];
const PERIODS = ["30d", "3m", "1y", "all"] as const;

/** Says how much one point in a chart is based on. */
const basedOn = (bucket: Bucket) => text.analysis.basedOn(bucket.stats.shotCount, bucket.targets, bucket.trainings);

/** The part of the address decides if it is about one training only. */
const showOnly = (trainingId: string) => goTo(trainingId ? `/analysis?training=${trainingId}` : "/analysis", true);

export function AnalysisScreen({ trainings, trainingId }: { trainings: TrainingWithTargets[]; trainingId: string | null }) {
  const words = text.analysis;
  const single = trainings.find((t) => t.id === trainingId && t.targets.length > 0) ?? null;
  const [stored, setFilter] = useStoredFilter(trainings);
  const filter = useMemo<Filter>(
    () => (single ? { ...stored, trainingId: single.id, targetTypeId: single.targetTypeId } : stored), [stored, single],
  );
  const [chosenTopic, setTopic] = useState<Topic>("score");
  // How often somebody trains cannot be seen in one training.
  const topics = single ? TOPICS.filter((t) => t !== "activity") : TOPICS;
  const topic = topics.includes(chosenTopic) ? chosenTopic : "score";
  const [showFilter, setShowFilter] = useState(false);
  const guns = useGuns();
  const type = targetTypeById(filter.targetTypeId);

  const matching = useMemo(() => applyFilter(trainings, filter), [trainings, filter]);
  const buckets = useMemo(
    () => (single ? targetBuckets(single, type) : toBuckets(matching, filter.groupBy, type)), [single, matching, filter, type],
  );
  const total = useMemo(() => calculateStats(matching.flatMap((t) => t.targets), type), [matching, type]);

  const gun = guns.find((g) => g.id === filter.gunId);
  const details = [
    text.disciplines[type.id].short, !single && gun?.name, single ? words.per.target : words.per[filter.groupBy],
    !single && filter.period === "custom" && words.range(filter.from, filter.to),
    matching.some((t) => t.isExample) && text.common.exampleData,
  ].filter(Boolean).join(" · ");

  return (
    <>
      <header className="home-header"><h1>{text.common.analysis}</h1></header>
      <div className="filter-bar">
        {single ? (
          <div className="one-training">
            <span>{words.oneTraining(formatDay(single.date, true))}</span>
            <button className="icon-button" onClick={() => showOnly("")} aria-label={words.allTrainings}><Icon name="close" size={20} /></button>
          </div>
        ) : (
          <Segmented<Period>
            label={words.period} options={PERIODS.map((value) => ({ value, label: words.periods[value] }))}
            value={filter.period} onChange={(period) => setFilter({ ...filter, period })}
          />
        )}
        <button className="filter-summary" onClick={() => setShowFilter(true)}><Icon name="filter" size={20} /><span>{details}</span></button>
      </div>
      <Segmented
        label={words.topic} options={topics.map((value) => ({ value, label: words.topics[value] }))}
        value={topic} onChange={setTopic}
      />

      {matching.length === 0 ? (
        <section className="empty">
          <Owl mood="think" size={130} />
          <h2>{words.nothingFound}</h2>
          <p>{words.nothingFoundHint}</p>
        </section>
      ) : (
        <div className="charts">
          {topic === "score" && <ScoreCharts buckets={buckets} total={total} />}
          {topic === "aim" && <AimCharts buckets={buckets} total={total} trainings={matching} type={type} />}
          {topic === "group" && <GroupCharts buckets={buckets} total={total} />}
          {(topic === "aim" || topic === "group") && <CoachAnalysis trainings={matching} type={type} single={single} all={trainings} />}{/* coach */}
          {topic === "activity" && <ActivityCharts trainings={matching} total={total} type={type} />}
        </div>
      )}
      {showFilter && <FilterSheet filter={filter} trainings={trainings} onChange={setFilter} onClose={() => setShowFilter(false)} />}
    </>
  );
}

function ScoreCharts({ buckets, total }: { buckets: Bucket[]; total: Stats }) {
  const labels = buckets.map((b) => b.label);
  const decimals = buckets.map((b) => b.stats.averageDecimal);
  const change = trend(decimals);
  const words = text.analysis;
  const rings = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
  const ringNames = rings.map((r) => (r === 0 ? words.miss : String(r)));
  return (
    <>
      <Headline value={formatNumber(total.averageDecimal, 2)} label={words.decimalPerShot}>
        {change === null ? words.noTrend
          : words.trend(change >= 0 ? "▲" : "▼", formatNumber(Math.abs(change), 2))}
      </Headline>
      <ChartCard
        title={words.scoreOverTime}
        hint={words.scoreOverTimeHint}
        options={(c) => lineOptions(c, labels, [{ name: text.training.ringsPerShot, values: decimals }], { digits: 2, notes: buckets.map(basedOn) })}
        table={[[words.point, words.decimal, words.fullRings, text.common.shots], ...buckets.map((b) =>
          [b.label, formatNumber(b.stats.averageDecimal, 2), formatNumber(b.stats.averageRing, 2), b.stats.shotCount])]}
      />
      <ChartCard
        title={words.ringsHit} hint={words.ringsHitHint(total.shotCount, total.innerTens)}
        options={(c) => barOptions(c, ringNames, [{ name: text.common.shots, values: rings.map((r) => total.ringCounts[r]) }], {
          notes: rings.map((r) => words.shareOf(formatNumber((100 * total.ringCounts[r]) / total.shotCount, 1), total.shotCount)),
        })}
        table={[[words.ring, text.common.shots, words.share], ...rings.map((r, i) =>
          [ringNames[i], total.ringCounts[r], `${formatNumber((100 * total.ringCounts[r]) / total.shotCount, 1)} %`])]}
      />
    </>
  );
}

function AimCharts({ buckets, total, trainings, type }: {
  buckets: Bucket[]; total: Stats; trainings: TrainingWithTargets[]; type: TargetType;
}) {
  const [view, setView] = useState<"drift" | "heat">("drift");
  const labels = buckets.map((b) => b.label);
  const offset = clearOffset(total, type);
  const mm = (value: number) => formatNumber(value, 1);
  const words = text.analysis;
  return (
    <>
      <Headline value={`${mm(Math.hypot(total.centre.x, total.centre.y))} mm`} label={words.toMiddle}>
        {offset ? words.offset(offset) : words.noOffset}
      </Headline>
      <section className="card chart-card">
        <header><h3>{view === "drift" ? words.driftTitle : words.heatTitle}</h3></header>
        <Segmented
          label={words.view} value={view} onChange={setView}
          options={[{ value: "drift", label: words.drift }, { value: "heat", label: words.heatMap }]}
        />
        <AimMap
          type={type} view={view} 
          centres={buckets.filter((b) => b.stats.shotCount > b.stats.misses).map((b) => ({
            at: b.stats.centre, note: `${b.label}: ${describeOffset(b.stats.centre, 0.05) ?? words.centred} · ${basedOn(b)}`,
          }))}
          shots={trainings.flatMap((t) => t.targets).flatMap((t) => t.shots)}
        />
        <p className="hint">
          {view === "drift"
            ? words.driftHint
            : words.heatHint}
        </p>
      </section>
      <ChartCard
        title={words.driftOverTime} legend={[words.rightLeftLegend, words.highLowLegend]}
        hint={words.driftOverTimeHint}
        options={(c) => lineOptions(c, labels, [
          { name: words.rightLeft, values: buckets.map((b) => b.stats.centre.x) },
          { name: words.highLow, values: buckets.map((b) => b.stats.centre.y) },
        ], { zeroLine: true, notes: buckets.map(basedOn) })}
        table={[[words.point, words.rightLeft, words.highLow], ...buckets.map((b) =>
          [b.label, mm(b.stats.centre.x), mm(b.stats.centre.y)])]}
      />
    </>
  );
}

function GroupCharts({ buckets, total }: { buckets: Bucket[]; total: Stats }) {
  const labels = buckets.map((b) => b.label);
  const words = text.analysis;
  const lost = total.lostToAim + total.lostToSpread;
  const share = lost > 0 ? Math.round((100 * total.lostToSpread) / lost) : 0;
  return (
    <>
      <Headline value={`${share} %`} label={words.lostToSpread}>
        {share >= 50 ? words.adviceSpread : words.adviceAim}
      </Headline>
      <ChartCard
        title={words.lostPoints} legend={[words.aimLegend, words.spreadLegend]}
        hint={words.lostPointsHint}
        options={(c) => barOptions(c, labels, [
          { name: words.aim, values: buckets.map((b) => b.stats.lostToAim) },
          { name: words.spread, values: buckets.map((b) => b.stats.lostToSpread) },
        ], { digits: 2, stacked: true, notes: buckets.map(basedOn) })}
        table={[[words.point, words.aim, words.spread], ...buckets.map((b) =>
          [b.label, formatNumber(b.stats.lostToAim, 2), formatNumber(b.stats.lostToSpread, 2)])]}
      />
      <ChartCard
        title={words.groupSize}
        hint={words.groupSizeHint}
        options={(c) => lineOptions(c, labels, [{ name: words.distanceMm, values: buckets.map((b) => b.stats.meanRadiusMm) }], { notes: buckets.map(basedOn) })}
        table={[[words.point, words.averageDistanceMm, words.widestShotsMm], ...buckets.map((b) =>
          [b.label, formatNumber(b.stats.meanRadiusMm, 1), formatNumber(b.stats.extremeSpreadMm, 1)])]}
      />
    </>
  );
}

function ActivityCharts({ trainings, total, type }: { trainings: TrainingWithTargets[]; total: Stats; type: TargetType }) {
  const months = monthlyActivity(trainings);
  const names = months.map((m) => m.label);
  const monthNotes = months.map((m) => text.analysis.basedOn(m.shots, m.targets, m.trainings));
  const words = text.analysis;
  const single = toBuckets(trainings, "training", type);
  return (
    <>
      <Headline value={String(total.shotCount)} label={words.shotsInTrainings(trainings.length)}>
        {words.shotsOnAverage(Math.round(total.shotCount / trainings.length))}
      </Headline>
      <ChartCard
        title={words.trainingsPerMonth}
        options={(c) => barOptions(c, names, [{ name: text.common.trainings, values: months.map((m) => m.trainings) }], { notes: monthNotes })}
        table={[[text.common.month, text.common.trainings], ...months.map((m) => [m.label, m.trainings])]}
      />
      <ChartCard
        title={words.shotsPerMonth}
        options={(c) => barOptions(c, names, [{ name: text.common.shots, values: months.map((m) => m.shots) }], { notes: monthNotes })}
        table={[[text.common.month, text.common.shots], ...months.map((m) => [m.label, m.shots])]}
      />
      <ChartCard
        title={words.shotsPerTraining}
        options={(c) => barOptions(c, single.map((b) => b.label), [{ name: text.common.shots, values: single.map((b) => b.stats.shotCount) }], { notes: single.map(basedOn) })}
        table={[[text.common.date, text.common.shots], ...single.map((b) => [b.label, b.stats.shotCount])]}
      />
    </>
  );
}

function Headline({ value, label, children }: { value: string; label: string; children: React.ReactNode }) {
  return (
    <section className="headline">
      <p className="hero-number">{value}<small>{label}</small></p>
      <p>{children}</p>
    </section>
  );
}

function FilterSheet({ filter, trainings, onChange, onClose }: {
  filter: Filter; trainings: TrainingWithTargets[]; onChange: (f: Filter) => void; onClose: () => void;
}) {
  const guns = useGuns();
  const setDay = (change: Partial<Filter>) => onChange({ ...filter, period: "custom", ...change });
  return (
    <Sheet title={text.analysis.filter} onClose={onClose}>
      <label className="field">
        <span>{text.common.training}</span>
        <select value={filter.trainingId ?? ""} onChange={(e) => showOnly(e.target.value)}>
          <option value="">{text.analysis.allTrainings}</option>
          {trainings.filter((t) => t.targets.length > 0).map((t) => (
            <option key={t.id} value={t.id}>
              {[
                formatDay(t.date, true), text.disciplines[targetTypeById(t.targetTypeId).id].short,
                text.common.targets(t.targets.length), t.isExample && text.common.exampleData,
              ].filter(Boolean).join(" · ")}
            </option>
          ))}
        </select>
      </label>
      {/* One training needs no other choices. */}
      {!filter.trainingId && <>
      <label className="field">
        <span>{text.common.discipline}</span>
        <select value={filter.targetTypeId} onChange={(e) => onChange({ ...filter, targetTypeId: e.target.value })}>
          {TARGET_TYPES.map((type) => <option key={type.id} value={type.id}>{text.disciplines[type.id].name}</option>)}
        </select>
      </label>
      {guns.length > 0 && (
        <label className="field">
          <span>{text.common.gun}</span>
          <select value={filter.gunId ?? ""} onChange={(e) => onChange({ ...filter, gunId: e.target.value || null })}>
            <option value="">{text.analysis.allGuns}</option>
            {guns.map((gun) => <option key={gun.id} value={gun.id}>{gun.name}</option>)}
          </select>
        </label>
      )}
      <div className="field">
        <span>{text.analysis.groupBy}</span>
        <Segmented<GroupBy>
          label={text.analysis.groupBy} value={filter.groupBy} onChange={(groupBy) => onChange({ ...filter, groupBy })}
          options={[{ value: "training", label: text.common.training }, { value: "week", label: text.common.week }, { value: "month", label: text.common.month }]}
        />
      </div>
      <div className="field-row">
        <label className="field"><span>{text.analysis.periodFrom}</span><input type="date" value={filter.from} max={filter.to || undefined} onChange={(e) => setDay({ from: e.target.value })} /></label>
        <label className="field"><span>{text.analysis.periodTo}</span><input type="date" value={filter.to} min={filter.from || undefined} onChange={(e) => setDay({ to: e.target.value })} /></label>
      </div>
      </>}
      <button className="button primary large" onClick={onClose}>{text.analysis.showCharts}</button>
    </Sheet>
  );
}

/** Remembers the filter, so the analysis opens the way it was left. */
function useStoredFilter(trainings: TrainingWithTargets[]) {
  const [filter, setFilter] = useState<Filter>(() => {
    const standard: Filter = {
      targetTypeId: trainings[0]?.targetTypeId ?? TARGET_TYPES[0].id,
      gunId: null, period: "1y", from: "", to: toDay(new Date()), groupBy: "training",
    };
    try {
      return { ...standard, ...JSON.parse(localStorage.getItem("analysis-filter") ?? "{}") };
    } catch {
      return standard;
    }
  });
  useEffect(() => localStorage.setItem("analysis-filter", JSON.stringify(filter)), [filter]);
  return [filter, setFilter] as const;
}
