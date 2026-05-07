import React, { useState, Suspense, lazy } from "react";
import type { Chart, ChartType } from "../types";

const Plot = lazy(() => import("react-plotly.js"));

interface Props {
  charts: Chart[];
}

const TYPE_LABEL: Record<ChartType, string> = {
  histogram: "Histogram",
  boxplot:   "Boxplot",
  heatmap:   "Heatmap",
  bar:       "Bar Chart",
  line:      "Line Chart",
  scatter:   "Scatter Plot",
  pairplot:  "Pair Plot",
};

interface PlotlyFigure {
  data: object[];
  layout?: object;
}

const DARK_LAYOUT = {
  paper_bgcolor: "transparent",
  plot_bgcolor:  "transparent",
  font:   { color: "#94a3b8", size: 11 },
  margin: { l: 40, r: 20, t: 10, b: 40 },
  xaxis:  { gridcolor: "#1e293b", linecolor: "#334155", zerolinecolor: "#334155" },
  yaxis:  { gridcolor: "#1e293b", linecolor: "#334155", zerolinecolor: "#334155" },
  colorway: ["#6366f1", "#8b5cf6", "#06b6d4", "#f59e0b", "#10b981", "#f43f5e"],
} as const;

export default function ChartGrid({ charts }: Props) {
  const [expanded, setExpanded] = useState<number | null>(null);

  if (!charts.length) return null;

  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold text-slate-200">
        자동 생성 시각화 ({charts.length}개)
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {charts.map((chart, i) => (
          <ChartCard
            key={i}
            chart={chart}
            expanded={expanded === i}
            onExpand={() => setExpanded(expanded === i ? null : i)}
          />
        ))}
      </div>

      {expanded !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setExpanded(null)}
        >
          <div
            className="relative w-full max-w-5xl rounded-2xl bg-slate-900 border border-slate-700 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={() => setExpanded(null)} className="absolute right-4 top-4 text-slate-400 hover:text-white">✕</button>
            <h3 className="mb-4 text-lg font-semibold text-slate-100">{charts[expanded].title}</h3>
            <PlotWrapper data={charts[expanded].data} height={500} />
          </div>
        </div>
      )}
    </div>
  );
}

interface ChartCardProps {
  chart: Chart;
  expanded: boolean;
  onExpand: () => void;
}

function ChartCard({ chart, expanded, onExpand }: ChartCardProps) {
  return (
    <div className={`rounded-2xl border bg-slate-900 overflow-hidden transition-all ${
      expanded ? "border-indigo-500" : "border-slate-700 hover:border-slate-500"
    }`}>
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div>
          <span className="mr-2 rounded-md bg-indigo-900/50 px-2 py-0.5 text-xs text-indigo-300">
            {TYPE_LABEL[chart.type] ?? chart.type}
          </span>
          <span className="text-sm font-medium text-slate-200">{chart.title}</span>
        </div>
        <button onClick={onExpand}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          title="전체 화면"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 4h-4m4 0l-5-5" />
          </svg>
        </button>
      </div>
      <div className="p-2">
        <PlotWrapper data={chart.data} height={280} />
      </div>
    </div>
  );
}

interface PlotWrapperProps {
  data: string;
  height: number;
}

function PlotWrapper({ data, height }: PlotWrapperProps) {
  let parsed: PlotlyFigure;
  try {
    parsed = JSON.parse(data) as PlotlyFigure;
  } catch {
    return <div className="text-center text-slate-500 py-8">차트 로드 실패</div>;
  }

  return (
    <Suspense fallback={<div className="flex items-center justify-center text-slate-500 py-8">로딩 중...</div>}>
      <Plot
        data={parsed.data as Plotly.Data[]}
        layout={{ ...DARK_LAYOUT, ...(parsed.layout ?? {}), height, title: undefined } as Partial<Plotly.Layout>}
        config={{ displayModeBar: false, responsive: true }}
        style={{ width: "100%" }}
        useResizeHandler
      />
    </Suspense>
  );
}
