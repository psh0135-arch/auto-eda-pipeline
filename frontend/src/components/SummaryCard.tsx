import React, { useState } from "react";
import type { FileInfo, EDAResult, MissingEntry, OutlierEntry, DistributionEntry, CorrelationPair } from "../types";

interface Props {
  fileInfo: FileInfo;
  eda: EDAResult;
}

type TabId = "overview" | "missing" | "outliers" | "distribution" | "correlation";

interface Tab {
  id: TabId;
  label: string;
}

const TABS: Tab[] = [
  { id: "overview",     label: "데이터 개요" },
  { id: "missing",      label: "결측치" },
  { id: "outliers",     label: "이상치" },
  { id: "distribution", label: "분포" },
  { id: "correlation",  label: "상관관계" },
];

export default function SummaryCard({ fileInfo, eda }: Props) {
  const [tab, setTab] = useState<TabId>("overview");

  return (
    <div className="rounded-2xl bg-slate-900 border border-slate-700 overflow-hidden">
      <div className="flex gap-1 border-b border-slate-700 bg-slate-950 px-4 pt-3 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg whitespace-nowrap transition-colors ${
              tab === t.id ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-6">
        {tab === "overview"     && <OverviewTab fileInfo={fileInfo} />}
        {tab === "missing"      && <MissingTab data={eda.missing} />}
        {tab === "outliers"     && <OutliersTab data={eda.outliers} />}
        {tab === "distribution" && <DistributionTab data={eda.distribution} />}
        {tab === "correlation"  && <CorrelationTab pairs={eda.correlation.strong_pairs} />}
      </div>
    </div>
  );
}

// ─── 탭 컴포넌트 ──────────────────────────────────────────────

function OverviewTab({ fileInfo: f }: { fileInfo: FileInfo }) {
  const stats: { label: string; value: string | number }[] = [
    { label: "파일명",       value: f.filename },
    { label: "행 수",        value: f.rows.toLocaleString() },
    { label: "열 수",        value: f.columns },
    { label: "수치형 컬럼",  value: f.numeric_cols.length },
    { label: "범주형 컬럼",  value: f.categorical_cols.length },
    { label: "날짜형 컬럼",  value: f.datetime_cols.length },
    { label: "중복 행",      value: f.duplicate_rows.toLocaleString() },
    { label: "메모리 사용량", value: `${f.memory_mb} MB` },
    { label: "인코딩",       value: f.encoding },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-slate-800 p-3">
            <p className="text-xs text-slate-400">{s.label}</p>
            <p className="mt-1 font-semibold text-slate-100 truncate">{s.value}</p>
          </div>
        ))}
      </div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">컬럼 목록</p>
      <div className="flex flex-wrap gap-2">
        {f.column_names.map((col) => (
          <span key={col} className="rounded-lg bg-indigo-900/40 px-3 py-1 text-xs text-indigo-300 border border-indigo-700/40">
            {col}
          </span>
        ))}
      </div>
    </div>
  );
}

function MissingTab({ data }: { data: MissingEntry[] }) {
  if (!data.length) return <Empty message="결측치가 없습니다." />;
  return (
    <div className="space-y-3">
      {data.map((m) => (
        <div key={m.column} className="flex items-center gap-3">
          <span className="w-36 truncate text-sm text-slate-300">{m.column}</span>
          <div className="flex-1 rounded-full bg-slate-800 h-3 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-red-500"
              style={{ width: `${Math.min(m.missing_ratio, 100)}%` }} />
          </div>
          <span className="w-28 text-right text-sm text-slate-400">
            {m.missing_ratio}% ({m.missing_count.toLocaleString()}건)
          </span>
        </div>
      ))}
    </div>
  );
}

function OutliersTab({ data }: { data: Record<string, OutlierEntry> }) {
  const entries = Object.entries(data);
  if (!entries.length) return <Empty message="이상치가 감지되지 않았습니다." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-700 text-slate-400">
            <th className="pb-2 text-left">컬럼</th>
            <th className="pb-2 text-right">IQR 이상치</th>
            <th className="pb-2 text-right">Z-score 이상치</th>
            <th className="pb-2 text-right">하한</th>
            <th className="pb-2 text-right">상한</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([col, v]) => (
            <tr key={col} className="border-b border-slate-800 hover:bg-slate-800/50">
              <td className="py-2 font-medium text-slate-200">{col}</td>
              <td className="py-2 text-right text-amber-400">{v.iqr_outliers}</td>
              <td className="py-2 text-right text-red-400">{v.zscore_outliers}</td>
              <td className="py-2 text-right text-slate-400">{v.lower_fence}</td>
              <td className="py-2 text-right text-slate-400">{v.upper_fence}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DistributionTab({ data }: { data: Record<string, DistributionEntry> }) {
  const entries = Object.entries(data);
  if (!entries.length) return <Empty message="분포 분석 데이터가 없습니다." />;

  const shapeColor = (s: string) =>
    s === "normal" ? "text-green-400" : s === "right-skewed" ? "text-amber-400" : "text-red-400";

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-700 text-slate-400">
            <th className="pb-2 text-left">컬럼</th>
            <th className="pb-2 text-right">왜도 (Skewness)</th>
            <th className="pb-2 text-right">첨도 (Kurtosis)</th>
            <th className="pb-2 text-right">형태</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([col, v]) => (
            <tr key={col} className="border-b border-slate-800 hover:bg-slate-800/50">
              <td className="py-2 font-medium text-slate-200">{col}</td>
              <td className="py-2 text-right text-slate-300">{v.skewness}</td>
              <td className="py-2 text-right text-slate-300">{v.kurtosis}</td>
              <td className={`py-2 text-right font-medium ${shapeColor(v.shape)}`}>{v.shape}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CorrelationTab({ pairs }: { pairs: CorrelationPair[] }) {
  if (!pairs.length) return <Empty message="강한 상관관계(|r|≥0.5)가 없습니다." />;
  return (
    <div className="space-y-3">
      {pairs.map((p, i) => {
        const abs = Math.abs(p.correlation);
        const color = abs >= 0.8 ? "bg-indigo-500" : abs >= 0.6 ? "bg-violet-500" : "bg-purple-500";
        return (
          <div key={i} className="flex items-center gap-3">
            <span className="w-48 truncate text-sm text-slate-300">{p.col_a} ↔ {p.col_b}</span>
            <div className="flex-1 rounded-full bg-slate-800 h-3 overflow-hidden">
              <div className={`h-full rounded-full ${color}`} style={{ width: `${abs * 100}%` }} />
            </div>
            <span className="w-24 text-right text-sm text-slate-400">
              {p.correlation} ({p.direction.includes("양") ? "+" : "-"})
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Empty({ message }: { message: string }) {
  return <div className="py-12 text-center text-slate-500">{message}</div>;
}
