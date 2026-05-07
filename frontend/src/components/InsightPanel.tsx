import React from "react";
import type { Insight, InsightType } from "../types";

interface Props {
  insights: Insight[];
}

interface TypeConfig {
  label: string;
  bg: string;
  border: string;
  dot: string;
  text: string;
}

const TYPE_CONFIG: Record<InsightType, TypeConfig> = {
  pattern: { label: "패턴", bg: "bg-indigo-900/30", border: "border-indigo-700/50", dot: "bg-indigo-400", text: "text-indigo-300" },
  risk:    { label: "위험", bg: "bg-red-900/30",    border: "border-red-700/50",    dot: "bg-red-400",    text: "text-red-300" },
  opportunity: { label: "기회", bg: "bg-emerald-900/30", border: "border-emerald-700/50", dot: "bg-emerald-400", text: "text-emerald-300" },
  action:  { label: "액션", bg: "bg-amber-900/30",  border: "border-amber-700/50",  dot: "bg-amber-400",  text: "text-amber-300" },
};

export default function InsightPanel({ insights }: Props) {
  if (!insights.length) return null;

  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold text-slate-200">
        AI 인사이트 ({insights.length}개)
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {insights.map((item, i) => {
          const cfg = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.action;
          return (
            <div key={i} className={`rounded-xl border p-4 ${cfg.bg} ${cfg.border}`}>
              <div className="flex items-center gap-2 mb-2">
                <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />
                <span className={`text-xs font-semibold uppercase tracking-wider ${cfg.text}`}>
                  {cfg.label}
                </span>
              </div>
              <p className="font-semibold text-slate-100 text-sm mb-1">{item.title}</p>
              <p className="text-sm text-slate-400 leading-relaxed">{item.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
