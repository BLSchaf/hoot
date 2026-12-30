import type { EChartsCoreOption } from "echarts/core";
import type { ChartColours } from "../components/Chart.tsx";
import { formatNumber, locale } from "../language/language.ts";

interface TooltipLine {
  dataIndex: number;
  marker: string;
  seriesName: string;
  value: number;
}

/** Settings that all charts share: calm grid, no decoration, one y-axis. */
function base(colours: ChartColours, labels: string[], digits: number, notes?: string[]): EChartsCoreOption {
  const text = { color: colours.text, fontFamily: "Nunito Variable, sans-serif", fontSize: 12 };
  return {
    animationDuration: 500,
    grid: { left: 4, right: 14, top: 14, bottom: 4, containLabel: true },
    xAxis: {
      type: "category", data: labels, axisTick: { show: false },
      axisLine: { lineStyle: { color: colours.grid } },
      axisLabel: { ...text, hideOverlap: true },
    },
    yAxis: {
      type: "value", splitNumber: 4, splitLine: { lineStyle: { color: colours.grid } },
      axisLabel: { ...text, formatter: (value: number) => value.toLocaleString(locale) },
    },
    tooltip: {
      trigger: "axis", confine: true, backgroundColor: colours.surface, borderColor: colours.grid,
      textStyle: { ...text, fontSize: 13 }, axisPointer: { lineStyle: { color: colours.text } },
      // All parts come from our own texts and numbers, nothing the user typed.
      formatter: (lines: TooltipLine[]) => {
        const index = lines[0].dataIndex;
        return [
          `<b>${labels[index]}</b>`,
          ...lines.map((l) => `${l.marker}${l.seriesName}: <b>${formatNumber(l.value, digits)}</b>`),
          ...(notes ? [`<small>${notes[index]}</small>`] : []),
        ].join("<br>");
      },
    },
  };
}

/** notes: one line per point that says what it is based on. */
interface Extras {
  digits?: number;
  notes?: string[];
}

interface Series {
  name: string;
  values: number[];
}

export function lineOptions(
  colours: ChartColours, labels: string[], series: Series[], { digits = 1, zeroLine = false, notes }: Extras & { zeroLine?: boolean } = {},
): EChartsCoreOption {
  const options = base(colours, labels, digits, notes);
  return {
    ...options,
    // The scale follows the data: small changes are what matters here.
    yAxis: { ...(options.yAxis as object), scale: !zeroLine },
    series: series.map(({ name, values }, i) => {
      const colour = i === 0 ? colours.first : colours.second;
      return {
        name, type: "line", data: values, symbol: "circle", symbolSize: 7, showAllSymbol: values.length < 25,
        lineStyle: { width: 2, color: colour },
        itemStyle: { color: colour },
        ...(zeroLine && i === 0 && {
          markLine: {
            silent: true, symbol: "none", label: { show: false },
            lineStyle: { color: colours.text, type: "solid", width: 1 }, data: [{ yAxis: 0 }],
          },
        }),
      };
    }),
  };
}

export function barOptions(
  colours: ChartColours, labels: string[], series: Series[], { digits = 0, stacked = false, notes }: Extras & { stacked?: boolean } = {},
): EChartsCoreOption {
  return {
    ...base(colours, labels, digits, notes),
    series: series.map(({ name, values }, i) => {
      const isTop = !stacked || i === series.length - 1;
      return {
        name, type: "bar", data: values, barMaxWidth: 26, barCategoryGap: "28%",
        ...(stacked && { stack: "all" }),
        itemStyle: {
          color: i === 0 ? colours.first : colours.second,
          borderRadius: isTop ? [4, 4, 0, 0] : 0,
          // A thin gap in the colour of the card separates stacked parts.
          ...(stacked && { borderColor: colours.surface, borderWidth: 1 }),
        },
      };
    }),
  };
}
