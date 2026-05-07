// ─── 파일 메타 ───────────────────────────────────────────────
export interface MissingSummaryEntry {
  count: number;
  ratio: number;
}

export interface FileInfo {
  filename: string;
  rows: number;
  columns: number;
  column_names: string[];
  numeric_cols: string[];
  categorical_cols: string[];
  datetime_cols: string[];
  memory_mb: number;
  encoding: string;
  duplicate_rows: number;
  missing_summary: Record<string, MissingSummaryEntry>;
}

// ─── EDA ──────────────────────────────────────────────────────
export interface MissingEntry {
  column: string;
  missing_count: number;
  missing_ratio: number;
}

export interface OutlierEntry {
  iqr_outliers: number;
  zscore_outliers: number;
  lower_fence: number;
  upper_fence: number;
}

export type DistributionShape = "normal" | "right-skewed" | "left-skewed";

export interface DistributionEntry {
  skewness: number;
  kurtosis: number;
  shape: DistributionShape;
}

export interface CatFreqTopValue {
  value: string;
  count: number;
  ratio: number;
}

export interface CatFreqEntry {
  unique_count: number;
  top_values: CatFreqTopValue[];
}

export interface CorrelationPair {
  col_a: string;
  col_b: string;
  correlation: number;
  direction: string;
}

export interface CorrelationResult {
  matrix: Record<string, Record<string, number>>;
  strong_pairs: CorrelationPair[];
}

export interface EDAResult {
  describe: Record<string, Record<string, number>>;
  missing: MissingEntry[];
  outliers: Record<string, OutlierEntry>;
  distribution: Record<string, DistributionEntry>;
  correlation: CorrelationResult;
  categorical_freq: Record<string, CatFreqEntry>;
  target_candidates: string[];
}

// ─── 차트 / 인사이트 ──────────────────────────────────────────
export type ChartType =
  | "histogram"
  | "boxplot"
  | "heatmap"
  | "bar"
  | "line"
  | "scatter"
  | "pairplot";

export interface Chart {
  type: ChartType;
  title: string;
  data: string; // JSON-serialised Plotly figure
}

export type InsightType = "pattern" | "risk" | "opportunity" | "action";

export interface Insight {
  type: InsightType;
  title: string;
  description: string;
}

// ─── 최종 분석 결과 ───────────────────────────────────────────
export interface AnalysisResult {
  file_info: FileInfo;
  eda: EDAResult;
  charts: Chart[];
  insights: Insight[];
}

// ─── UI 상태 ──────────────────────────────────────────────────
export type AnalysisState = "idle" | "loading" | "done" | "error";
