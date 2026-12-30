import { useEffect, useMemo, useState } from "react";
import type { TrainingWithTargets } from "../data/types.ts";
import { toDay, useGuns } from "../data/database.ts";
import { TARGET_TYPES, targetTypeById, type TargetType } from "../scoring/targets.ts";
import { calculateStats, type Stats } from "../stats/stats.ts";
import {
  applyFilter, monthlyActivity, toBuckets, trend, type Bucket, type Filter, type GroupBy, type Period,
} from "../stats/filter.ts";
import { barOptions, lineOptions } from "../stats/charts.ts";
import { clearOffset } from "../owl/advice.ts";
import { Owl } from "../owl/Owl.tsx";
import { ChartCard } from "../components/Chart.tsx";
import { Icon } from "../components/Icon.tsx";
import { Segmented } from "../components/Segmented.tsx";
import { Sheet } from "../components/Sheet.tsx";
import { AimMap } from "../components/AimMap.tsx";

type Topic = "score" | "aim" | "group" | "activity";

const TOPICS: { value: Topic; label: string }[] = [
  { value: "score", label: "Score" }, { value: "aim", label: "Aim" },
  { value: "group", label: "Group" }, { value: "activity", label: "Activity" },
];
const PERIODS: { value: Period; label: string }[] = [
  { value: "30d", label: "30 days" }, { value: "3m", label: "3 months" },
  { value: "1y", label: "1 year" }, { value: "all", label: "All" },
];

export function AnalysisScreen({ trainings }: { trainings: TrainingWithTargets[] }) {
  const [filter, setFilter] = useStoredFilter(trainings);
  const [topic, setTopic] = useState<Topic>("score");
  const [showFilter, setShowFilter] = useState(false);
  const guns = useGuns();
  const type = targetTypeById(filter.targetTypeId);

  const matching = useMemo(() => applyFilter(trainings, filter), [trainings, filter]);
  const buckets = useMemo(() => toBuckets(matching, filter.groupBy, type), [matching, filter, type]);
  const total = useMemo(() => calculateStats(matching.flatMap((t) => t.targets), type), [matching, type]);

  const gun = guns.find((g) => g.id === filter.gunId);
  const details = [
    type.shortName, gun?.name, `per ${filter.groupBy}`,
    filter.period === "custom" && `${filter.from || "start"} to ${filter.to || "today"}`,
    matching.some((t) => t.isExample) && "example data",
  ].filter(Boolean).join(" · ");

  return (
    <>
      <header className="home-header"><h1>Analysis</h1></header>
      <div className="filter-bar">
        <Segmented label="Period" options={PERIODS} value={filter.period} onChange={(period) => setFilter({ ...filter, period })} />
        <button className="filter-summary" onClick={() => setShowFilter(true)}><Icon name="filter" size={20} /><span>{details}</span></button>
      </div>
      <Segmented label="Topic" options={TOPICS} value={topic} onChange={setTopic} />

      {matching.length === 0 ? (
        <section className="empty">
          <Owl mood="think" size={130} />
          <h2>No clues in this period</h2>
          <p>Choose a longer period or another discipline, or scan a new target.</p>
        </section>
      ) : (
        <div className="charts">
          {topic === "score" && <ScoreCharts buckets={buckets} total={total} />}
          {topic === "aim" && <AimCharts buckets={buckets} total={total} trainings={matching} type={type} />}
          {topic === "group" && <GroupCharts buckets={buckets} total={total} />}
          {topic === "activity" && <ActivityCharts trainings={matching} total={total} type={type} />}
        </div>
      )}
      {showFilter && <FilterSheet filter={filter} onChange={setFilter} onClose={() => setShowFilter(false)} />}
    </>
  );
}

function ScoreCharts({ buckets, total }: { buckets: Bucket[]; total: Stats }) {
  const labels = buckets.map((b) => b.label);
  const decimals = buckets.map((b) => b.stats.averageDecimal);
  const change = trend(decimals);
  const rings = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
  const ringNames = rings.map((r) => (r === 0 ? "Miss" : String(r)));
  return (
    <>
      <Headline value={total.averageDecimal.toFixed(2)} label="decimal rings per shot">
        {change === null ? "The trend appears after four points in the chart."
          : `${change >= 0 ? "▲" : "▼"} ${Math.abs(change).toFixed(2)} in the later half compared with the earlier half.`}
      </Headline>
      <ChartCard
        title="Score over time" hint="Average decimal rings per shot. The scale does not start at 0."
        options={(c) => lineOptions(c, labels, [{ name: "Rings per shot", values: decimals }], { digits: 2 })}
        table={[["Date", "Decimal", "Full rings", "Shots"], ...buckets.map((b) =>
          [b.label, b.stats.averageDecimal.toFixed(2), b.stats.averageRing.toFixed(2), b.stats.shotCount])]}
      />
      <ChartCard
        title="Which rings you hit" hint={`${total.shotCount} shots, ${total.innerTens} of them inner tens.`}
        options={(c) => barOptions(c, ringNames, [{ name: "Shots", values: rings.map((r) => total.ringCounts[r]) }])}
        table={[["Ring", "Shots", "Share"], ...rings.map((r, i) =>
          [ringNames[i], total.ringCounts[r], `${((100 * total.ringCounts[r]) / total.shotCount).toFixed(1)} %`])]}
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
  const mm = (value: number) => value.toFixed(1);
  return (
    <>
      <Headline value={`${Math.hypot(total.centre.x, total.centre.y).toFixed(1)} mm`} label="from the group centre to the middle">
        {offset ? `Your shots sit ${offset}.` : "That is small enough to be chance: no clear aiming error."}
      </Headline>
      <section className="card chart-card">
        <header><h3>{view === "drift" ? "How your group moves" : "Where your shots land"}</h3></header>
        <Segmented
          label="View" value={view} onChange={setView}
          options={[{ value: "drift", label: "Drift" }, { value: "heat", label: "Heat map" }]}
        />
        <AimMap
          type={type} view={view} centres={buckets.map((b) => b.stats.centre)}
          shots={trainings.flatMap((t) => t.targets).flatMap((t) => t.shots)}
        />
        <p className="hint">
          {view === "drift"
            ? "Each dot is the middle of one group, zoomed in. Pale = older, gold = newest."
            : "The darker the blue, the more shots landed there."}
        </p>
      </section>
      <ChartCard
        title="Drift over time" legend={["right (+) / left (−)", "high (+) / low (−)"]}
        hint="Position of the group centre in mm. 0 is the middle of the target."
        options={(c) => lineOptions(c, labels, [
          { name: "Right / left", values: buckets.map((b) => b.stats.centre.x) },
          { name: "High / low", values: buckets.map((b) => b.stats.centre.y) },
        ], { zeroLine: true })}
        table={[["Date", "Right / left", "High / low"], ...buckets.map((b) =>
          [b.label, mm(b.stats.centre.x), mm(b.stats.centre.y)])]}
      />
    </>
  );
}

function GroupCharts({ buckets, total }: { buckets: Bucket[]; total: Stats }) {
  const labels = buckets.map((b) => b.label);
  const lost = total.lostToAim + total.lostToSpread;
  const share = lost > 0 ? Math.round((100 * total.lostToSpread) / lost) : 0;
  return (
    <>
      <Headline value={`${share} %`} label="of your lost points are due to spread">
        {share >= 50 ? "A steadier hold and trigger bring the most." : "Moving the group (sights or aiming point) brings the most."}
      </Headline>
      <ChartCard
        title="Where points get lost" legend={["Aim: group off centre", "Spread: shots scattered"]}
        hint="Decimal rings per hit that are missing to a perfect 10.9."
        options={(c) => barOptions(c, labels, [
          { name: "Aim", values: buckets.map((b) => b.stats.lostToAim) },
          { name: "Spread", values: buckets.map((b) => b.stats.lostToSpread) },
        ], { digits: 2, stacked: true })}
        table={[["Date", "Aim", "Spread"], ...buckets.map((b) =>
          [b.label, b.stats.lostToAim.toFixed(2), b.stats.lostToSpread.toFixed(2)])]}
      />
      <ChartCard
        title="Group size" hint="Average distance of the shots from their group centre in mm. Smaller is better."
        options={(c) => lineOptions(c, labels, [{ name: "Distance (mm)", values: buckets.map((b) => b.stats.meanRadiusMm) }])}
        table={[["Date", "Average distance (mm)", "Widest two shots (mm)"], ...buckets.map((b) =>
          [b.label, b.stats.meanRadiusMm.toFixed(1), b.stats.extremeSpreadMm.toFixed(1)])]}
      />
    </>
  );
}

function ActivityCharts({ trainings, total, type }: { trainings: TrainingWithTargets[]; total: Stats; type: TargetType }) {
  const months = monthlyActivity(trainings);
  const names = months.map((m) => m.label);
  const single = toBuckets(trainings, "training", type);
  return (
    <>
      <Headline value={String(total.shotCount)} label={`shots in ${trainings.length} ${trainings.length === 1 ? "training" : "trainings"}`}>
        On average {Math.round(total.shotCount / trainings.length)} shots per training.
      </Headline>
      <ChartCard
        title="Trainings per month"
        options={(c) => barOptions(c, names, [{ name: "Trainings", values: months.map((m) => m.trainings) }])}
        table={[["Month", "Trainings"], ...months.map((m) => [m.label, m.trainings])]}
      />
      <ChartCard
        title="Shots per month"
        options={(c) => barOptions(c, names, [{ name: "Shots", values: months.map((m) => m.shots) }])}
        table={[["Month", "Shots"], ...months.map((m) => [m.label, m.shots])]}
      />
      <ChartCard
        title="Shots per training"
        options={(c) => barOptions(c, single.map((b) => b.label), [{ name: "Shots", values: single.map((b) => b.stats.shotCount) }])}
        table={[["Date", "Shots"], ...single.map((b) => [b.label, b.stats.shotCount])]}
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

function FilterSheet({ filter, onChange, onClose }: { filter: Filter; onChange: (f: Filter) => void; onClose: () => void }) {
  const guns = useGuns();
  const setDay = (change: Partial<Filter>) => onChange({ ...filter, period: "custom", ...change });
  return (
    <Sheet title="Filter" onClose={onClose}>
      <label className="field">
        <span>Discipline</span>
        <select value={filter.targetTypeId} onChange={(e) => onChange({ ...filter, targetTypeId: e.target.value })}>
          {TARGET_TYPES.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
        </select>
      </label>
      {guns.length > 0 && (
        <label className="field">
          <span>Gun</span>
          <select value={filter.gunId ?? ""} onChange={(e) => onChange({ ...filter, gunId: e.target.value || null })}>
            <option value="">All guns</option>
            {guns.map((gun) => <option key={gun.id} value={gun.id}>{gun.name}</option>)}
          </select>
        </label>
      )}
      <div className="field">
        <span>One point in the charts is one</span>
        <Segmented<GroupBy>
          label="Group by" value={filter.groupBy} onChange={(groupBy) => onChange({ ...filter, groupBy })}
          options={[{ value: "training", label: "Training" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]}
        />
      </div>
      <div className="field-row">
        <label className="field"><span>Own period from</span><input type="date" value={filter.from} max={filter.to || undefined} onChange={(e) => setDay({ from: e.target.value })} /></label>
        <label className="field"><span>to</span><input type="date" value={filter.to} min={filter.from || undefined} onChange={(e) => setDay({ to: e.target.value })} /></label>
      </div>
      <button className="button primary large" onClick={onClose}>Show charts</button>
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
