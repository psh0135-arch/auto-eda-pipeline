import React, { useState } from "react";
import UploadZone from "../components/UploadZone";
import SummaryCard from "../components/SummaryCard";
import ChartGrid from "../components/ChartGrid";
import InsightPanel from "../components/InsightPanel";
import { processCSV } from "../services/csvProcessor";
import type { AnalysisResult, AnalysisState, FileInfo } from "../types";

export default function Dashboard() {
  const [state, setState] = useState<AnalysisState>("idle");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string>("");

  async function handleFile(file: File): Promise<void> {
    setState("loading");
    setError("");
    try {
      const data = await processCSV(file);
      setResult(data);
      setState("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "알 수 없는 오류");
      setState("error");
    }
  }

  function reset(): void {
    setState("idle");
    setResult(null);
    setError("");
  }

  return (
    <div className="min-h-screen bg-[#0f0f14]">
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur sticky top-0 z-40">
        <div className="mx-auto max-w-7xl px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600">
              <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-base font-bold text-white leading-none">AutoEDA</h1>
              <p className="text-xs text-slate-500">Insight Pipeline</p>
            </div>
          </div>
          {state === "done" && (
            <button onClick={reset}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 transition-colors">
              새 파일 분석
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8 space-y-8">
        {(state === "idle" || state === "error") && (
          <div className="mx-auto max-w-2xl">
            <div className="mb-8 text-center">
              <h2 className="text-3xl font-bold text-white mb-2">CSV 한 번으로 전문가 수준의 분석</h2>
              <p className="text-slate-400">업로드 즉시 데이터 구조 · EDA · 시각화 · 인사이트를 자동 생성합니다</p>
              <p className="mt-1 text-xs text-slate-600">브라우저에서 직접 처리 — 서버 전송 없음</p>
            </div>
            {state === "error" && (
              <div className="mb-4 rounded-xl bg-red-900/30 border border-red-700/50 p-4 text-red-300 text-sm">
                오류: {error}
              </div>
            )}
            <UploadZone onFile={handleFile} loading={false} />
            <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              {FEATURES.map((f) => (
                <div key={f.text} className="rounded-xl bg-slate-900 border border-slate-800 p-3">
                  <p className="text-2xl mb-1">{f.icon}</p>
                  <p className="text-xs text-slate-400">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {state === "loading" && (
          <div className="mx-auto max-w-2xl">
            <UploadZone onFile={handleFile} loading={true} />
            <div className="mt-6 flex flex-col items-center gap-3">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
              <p className="text-sm text-slate-400">EDA 분석 및 차트 생성 중...</p>
            </div>
          </div>
        )}

        {state === "done" && result && (
          <>
            <FileInfoBanner fileInfo={result.file_info} />
            <SummaryCard fileInfo={result.file_info} eda={result.eda} />
            <InsightPanel insights={result.insights} />
            <ChartGrid charts={result.charts} />
          </>
        )}
      </main>
    </div>
  );
}

// ─── 상수 ─────────────────────────────────────────────────────
const FEATURES: { icon: string; text: string }[] = [
  { icon: "📊", text: "데이터 개요 자동 분석" },
  { icon: "🔍", text: "EDA 엔진 자동 실행" },
  { icon: "📈", text: "시각화 6종 자동 생성" },
  { icon: "💡", text: "패턴·위험·기회 인사이트" },
];

// ─── 서브 컴포넌트 ────────────────────────────────────────────
function FileInfoBanner({ fileInfo: f }: { fileInfo: FileInfo }) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl bg-indigo-950/40 border border-indigo-800/40 px-5 py-3">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
        <span className="text-sm font-medium text-slate-200">{f.filename}</span>
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-slate-400">
        <span>{f.rows.toLocaleString()} 행</span>
        <span>{f.columns} 열</span>
        <span>{f.numeric_cols.length} 수치형</span>
        <span>{f.categorical_cols.length} 범주형</span>
        <span>{f.memory_mb} MB</span>
        {f.duplicate_rows > 0 && (
          <span className="text-amber-400">{f.duplicate_rows} 중복행</span>
        )}
      </div>
    </div>
  );
}
