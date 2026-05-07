import React, { useState, Suspense, lazy } from "react";

const Plot = lazy(() => import("react-plotly.js"));

const TYPE_LABEL = {
  histogram: "Histogram",
  boxplot: "Boxplot",
  heatmap: "Heatmap",
  bar: "Bar Chart",
  line: "Line Chart",
  scatter: "Scatter Plot",
  pairplot: "Pair Plot",
};

export default function ChartGrid({ charts }) {
  const [expanded, setExpanded] = useState(null);

  if (!charts || charts.length === 0) return null;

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
            onExpand={() => setExpanded(expanded === i ? null : i)}
            expanded={expanded === i}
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
            <button
              onClick={() => setExpanded(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white"
            >
              ✕
            </button>
            <h3 className="mb-4 text-lg font-semibold text-slate-100">
              {charts[expanded].title}
            </h3>
            <PlotWrapper data={charts[expanded].data} height={500} />
          </div>
        </div>
      )}
    </div>
  );
}

function ChartCard({ chart, onExpand, expanded }) {
  return (
    <div
      className={`rounded-2xl border bg-slate-900 overflow-hidden transition-all ${
        expanded ? "border-indigo-500" : "border-slate-700 hover:border-slate-500"
      }`}
    >
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div>
          <span className="mr-2 rounded-md bg-indigo-900/50 px-2 py-0.5 text-xs text-indigo-300">
            {TYPE_LABEL[chart.type] || chart.type}
          </span>
          <span className="text-sm font-medium text-slate-200">{chart.title}</span>
        </div>
        <button
          onClick={onExpand}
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

function PlotWrapper({ data, height }) {
  let parsed;
  try {
    parsed = typeof data === "string" ? JSON.parse(data) : data;
  } catch {
    return <div className="text-center text-slate-500 py-8">차트 로드 실패</div>;
  }

  const darkLayout = {
    paper_bgcolor: "transparent",
    plot_bgcolor: "transparent",
    font: { color: "#94a3b8", size: 11 },
    margin: { l: 40, r: 20, t: 10, b: 40 },
    xaxis: { gridcolor: "#1e293b", linecolor: "#334155", zerolinecolor: "#334155" },
    yaxis: { gridcolor: "#1e293b", linecolor: "#334155", zerolinecolor: "#334155" },
    colorway: ["#6366f1", "#8b5cf6", "#06b6d4", "#f59e0b", "#10b981", "#f43f5e"],
  };

  return (
    <Suspense fallback={<div className="h-full flex items-center justify-center text-slate-500">로딩 중...</div>}>
      <Plot
        data={parsed.data || []}
        layout={{ ...darkLayout, ...parsed.layout, height, title: undefined }}
        config={{ displayModeBar: false, responsive: true }}
        style={{ width: "100%" }}
        useResizeHandler
      />
    </Suspense>
  );
}
