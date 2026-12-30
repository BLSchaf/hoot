import { useEffect, useRef, useState, type ReactNode } from "react";
import { init, use, type EChartsCoreOption } from "echarts/core";
import { BarChart, LineChart } from "echarts/charts";
import { GridComponent, MarkLineComponent, TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import { Icon } from "./Icon.tsx";
import { text } from "../language/language.ts";

// Only the parts of ECharts that we need, to keep the app small.
use([BarChart, LineChart, GridComponent, MarkLineComponent, TooltipComponent, SVGRenderer]);

export interface ChartColours {
  first: string;
  second: string;
  text: string;
  grid: string;
  surface: string;
}

function readColours(): ChartColours {
  const style = getComputedStyle(document.documentElement);
  const get = (name: string) => style.getPropertyValue(name).trim();
  return {
    first: get("--series-1"), second: get("--series-2"), text: get("--ink-2"),
    grid: get("--line"), surface: get("--card"),
  };
}

/** Changes when the phone switches between light and dark. */
function useColours(): ChartColours {
  const [colours, setColours] = useState(readColours);
  useEffect(() => {
    const dark = matchMedia("(prefers-color-scheme: dark)");
    const update = () => setColours(readColours());
    dark.addEventListener("change", update);
    return () => dark.removeEventListener("change", update);
  }, []);
  return colours;
}

interface Props {
  title: string;
  /** One sentence that says what the chart shows. */
  hint?: string;
  /** Names of the two series, if there are two. */
  legend?: [string, string];
  options: (colours: ChartColours) => EChartsCoreOption;
  /** The same data as a table: first row = headings. */
  table: (string | number)[][];
  children?: ReactNode;
}

export function ChartCard({ title, hint, legend, options, table, children }: Props) {
  const [asTable, setAsTable] = useState(false);
  const [headings, ...rows] = table;
  return (
    <section className="card chart-card">
      <header>
        <h3>{title}</h3>
        <button
          className="icon-button small" aria-pressed={asTable} onClick={() => setAsTable(!asTable)}
          aria-label={asTable ? text.analysis.showAsChart : text.analysis.showAsTable}
        >
          <Icon name={asTable ? "chart" : "table"} size={20} />
        </button>
      </header>
      {hint && <p className="hint">{hint}</p>}
      {legend && !asTable && (
        <p className="legend"><span><i className="series-1" />{legend[0]}</span><span><i className="series-2" />{legend[1]}</span></p>
      )}
      {asTable ? (
        <div className="table-scroll">
          <table>
            <thead><tr>{headings.map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{rows.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c}>{cell}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : (
        <Chart options={options} label={title} />
      )}
      {children}
    </section>
  );
}

function Chart({ options, label }: { options: Props["options"]; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const chart = useRef<ReturnType<typeof init> | null>(null);
  const colours = useColours();

  useEffect(() => {
    chart.current = init(box.current!, null, { renderer: "svg" });
    const observer = new ResizeObserver(() => chart.current?.resize());
    observer.observe(box.current!);
    return () => {
      observer.disconnect();
      chart.current?.dispose();
    };
  }, []);
  useEffect(() => {
    chart.current?.setOption(options(colours), true);
  });

  return <div ref={box} className="chart" role="img" aria-label={label} />;
}
