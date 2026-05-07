import Papa, { ParseResult } from "papaparse";
import type {
  AnalysisResult,
  FileInfo,
  EDAResult,
  Chart,
  Insight,
  MissingEntry,
  OutlierEntry,
  DistributionEntry,
  DistributionShape,
  CatFreqEntry,
  CorrelationResult,
  CorrelationPair,
} from "../types";

type Row = Record<string, unknown>;

// ─── 진입점 ───────────────────────────────────────────────────
export function processCSV(file: File): Promise<AnalysisResult> {
  return new Promise((resolve, reject) => {
    Papa.parse<Row>(file, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
      complete: (result: ParseResult<Row>) => {
        const { data, meta, errors } = result;
        if (errors.length > 0 && data.length === 0) {
          return reject(new Error("CSV 파싱 실패: " + errors[0].message));
        }
        if (data.length === 0) return reject(new Error("데이터가 비어 있습니다."));
        try {
          resolve(buildResult(file.name, data, meta.fields ?? []));
        } catch (e) {
          reject(e);
        }
      },
      error: (err: Error) => reject(new Error(err.message)),
    });
  });
}

// ─── 결과 조립 ────────────────────────────────────────────────
function buildResult(filename: string, rows: Row[], fields: string[]): AnalysisResult {
  const numCols = fields.filter((f) => rows.some((r) => typeof r[f] === "number"));
  const catCols = fields.filter((f) => !numCols.includes(f));
  const memBytes = JSON.stringify(rows).length;

  const fileInfo: FileInfo = {
    filename,
    rows: rows.length,
    columns: fields.length,
    column_names: fields,
    numeric_cols: numCols,
    categorical_cols: catCols,
    datetime_cols: [],
    memory_mb: +(memBytes / 1024 / 1024).toFixed(3),
    encoding: "auto",
    duplicate_rows: countDuplicates(rows),
    missing_summary: buildMissingSummary(rows, fields),
  };

  const eda: EDAResult = {
    describe: computeDescribe(rows, numCols),
    missing: computeMissing(rows, fields),
    outliers: computeOutliers(rows, numCols),
    distribution: computeDistribution(rows, numCols),
    correlation: computeCorrelation(rows, numCols),
    categorical_freq: computeCatFreq(rows, catCols),
    target_candidates: findTargetCandidates(numCols),
  };

  const charts = generateCharts(rows, numCols, catCols);
  const insights = generateInsights(eda);

  return { file_info: fileInfo, eda, charts, insights };
}

// ─── 헬퍼: 수치 추출 ──────────────────────────────────────────
function getNumericCol(rows: Row[], col: string): number[] {
  return rows
    .map((r) => r[col])
    .filter((v): v is number => typeof v === "number" && !isNaN(v));
}

function mean(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stdDev(arr: number[]): number {
  const m = mean(arr);
  return Math.sqrt(arr.reduce((a, b) => a + (b - m) ** 2, 0) / arr.length);
}

function quantile(sorted: number[], q: number): number {
  const idx = q * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function pearsonR(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 2) return 0;
  const av = a.slice(0, n);
  const bv = b.slice(0, n);
  const ma = mean(av);
  const mb = mean(bv);
  const num = av.reduce((s, v, i) => s + (v - ma) * (bv[i] - mb), 0);
  const denom = Math.sqrt(
    av.reduce((s, v) => s + (v - ma) ** 2, 0) *
    bv.reduce((s, v) => s + (v - mb) ** 2, 0)
  );
  return denom === 0 ? 0 : num / denom;
}

// ─── 중복 / 결측 ──────────────────────────────────────────────
function countDuplicates(rows: Row[]): number {
  const seen = new Set<string>();
  let count = 0;
  for (const r of rows) {
    const key = JSON.stringify(r);
    if (seen.has(key)) count++;
    else seen.add(key);
  }
  return count;
}

function buildMissingSummary(
  rows: Row[],
  fields: string[]
): FileInfo["missing_summary"] {
  const out: FileInfo["missing_summary"] = {};
  for (const f of fields) {
    const missing = rows.filter(
      (r) => r[f] === null || r[f] === undefined || r[f] === ""
    ).length;
    if (missing > 0)
      out[f] = { count: missing, ratio: +((missing / rows.length) * 100).toFixed(2) };
  }
  return out;
}

// ─── EDA 계산 ─────────────────────────────────────────────────
function computeDescribe(
  rows: Row[],
  numCols: string[]
): Record<string, Record<string, number>> {
  const stats = ["count", "mean", "std", "min", "25%", "50%", "75%", "max"] as const;
  const out: Record<string, Record<string, number>> = {};
  for (const s of stats) out[s] = {};

  for (const col of numCols) {
    const vals = getNumericCol(rows, col).sort((a, b) => a - b);
    if (!vals.length) continue;
    out["count"][col] = vals.length;
    out["mean"][col] = +mean(vals).toFixed(4);
    out["std"][col] = +stdDev(vals).toFixed(4);
    out["min"][col] = vals[0];
    out["25%"][col] = +quantile(vals, 0.25).toFixed(4);
    out["50%"][col] = +quantile(vals, 0.5).toFixed(4);
    out["75%"][col] = +quantile(vals, 0.75).toFixed(4);
    out["max"][col] = vals[vals.length - 1];
  }
  return out;
}

function computeMissing(rows: Row[], fields: string[]): MissingEntry[] {
  return fields
    .map((col) => {
      const count = rows.filter(
        (r) => r[col] === null || r[col] === undefined || r[col] === ""
      ).length;
      return { column: col, missing_count: count, missing_ratio: +((count / rows.length) * 100).toFixed(2) };
    })
    .filter((m) => m.missing_count > 0)
    .sort((a, b) => b.missing_ratio - a.missing_ratio);
}

function computeOutliers(rows: Row[], numCols: string[]): Record<string, OutlierEntry> {
  const out: Record<string, OutlierEntry> = {};
  for (const col of numCols) {
    const vals = getNumericCol(rows, col).sort((a, b) => a - b);
    if (vals.length < 4) continue;
    const q1 = quantile(vals, 0.25);
    const q3 = quantile(vals, 0.75);
    const iqr = q3 - q1;
    const lower = q1 - 1.5 * iqr;
    const upper = q3 + 1.5 * iqr;
    const iqrCount = vals.filter((v) => v < lower || v > upper).length;
    const m = mean(vals);
    const s = stdDev(vals);
    const zCount = s > 0 ? vals.filter((v) => Math.abs((v - m) / s) > 3).length : 0;
    if (iqrCount > 0 || zCount > 0) {
      out[col] = {
        iqr_outliers: iqrCount,
        zscore_outliers: zCount,
        lower_fence: +lower.toFixed(4),
        upper_fence: +upper.toFixed(4),
      };
    }
  }
  return out;
}

function computeDistribution(
  rows: Row[],
  numCols: string[]
): Record<string, DistributionEntry> {
  const out: Record<string, DistributionEntry> = {};
  for (const col of numCols) {
    const vals = getNumericCol(rows, col);
    if (vals.length < 3) continue;
    const m = mean(vals);
    const s = stdDev(vals);
    if (s === 0) continue;
    const n = vals.length;
    const skew = vals.reduce((a, v) => a + ((v - m) / s) ** 3, 0) / n;
    const kurt = vals.reduce((a, v) => a + ((v - m) / s) ** 4, 0) / n - 3;
    const shape: DistributionShape =
      skew > 1 ? "right-skewed" : skew < -1 ? "left-skewed" : "normal";
    out[col] = { skewness: +skew.toFixed(4), kurtosis: +kurt.toFixed(4), shape };
  }
  return out;
}

function computeCorrelation(rows: Row[], numCols: string[]): CorrelationResult {
  if (numCols.length < 2) return { matrix: {}, strong_pairs: [] };

  const matrix: Record<string, Record<string, number>> = {};
  for (const a of numCols) {
    matrix[a] = {};
    for (const b of numCols) {
      matrix[a][b] = +pearsonR(getNumericCol(rows, a), getNumericCol(rows, b)).toFixed(4);
    }
  }

  const pairs: CorrelationPair[] = [];
  for (let i = 0; i < numCols.length; i++) {
    for (let j = i + 1; j < numCols.length; j++) {
      const r = matrix[numCols[i]][numCols[j]];
      if (Math.abs(r) >= 0.5) {
        pairs.push({
          col_a: numCols[i],
          col_b: numCols[j],
          correlation: r,
          direction: r > 0 ? "양의 상관관계" : "음의 상관관계",
        });
      }
    }
  }

  return {
    matrix,
    strong_pairs: pairs
      .sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation))
      .slice(0, 10),
  };
}

function computeCatFreq(rows: Row[], catCols: string[]): Record<string, CatFreqEntry> {
  const out: Record<string, CatFreqEntry> = {};
  for (const col of catCols) {
    const freq: Record<string, number> = {};
    for (const r of rows) {
      const v = String(r[col] ?? "");
      freq[v] = (freq[v] ?? 0) + 1;
    }
    const sorted = Object.entries(freq)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10);
    out[col] = {
      unique_count: Object.keys(freq).length,
      top_values: sorted.map(([value, count]) => ({
        value,
        count,
        ratio: +((count / rows.length) * 100).toFixed(2),
      })),
    };
  }
  return out;
}

function findTargetCandidates(numCols: string[]): string[] {
  const kw = ["sales", "revenue", "price", "score", "target", "label", "매출", "수익", "점수", "가격"];
  const found = numCols.filter((c) => kw.some((k) => c.toLowerCase().includes(k)));
  return found.length ? found : numCols.slice(-1);
}

// ─── 차트 생성 ────────────────────────────────────────────────
function generateCharts(rows: Row[], numCols: string[], catCols: string[]): Chart[] {
  const charts: Chart[] = [];

  if (numCols.length >= 1) {
    const col = numCols[0];
    charts.push({
      type: "histogram",
      title: `${col} 분포`,
      data: JSON.stringify({
        data: [{ type: "histogram", x: getNumericCol(rows, col), name: col, marker: { color: "#6366f1" }, nbinsx: 30 }],
        layout: { bargap: 0.05 },
      }),
    });
  }

  if (numCols.length >= 1) {
    const traces = numCols.slice(0, 6).map((col) => ({
      type: "box",
      y: getNumericCol(rows, col),
      name: col,
      boxmean: true,
    }));
    charts.push({ type: "boxplot", title: "Boxplot — 이상치 분포", data: JSON.stringify({ data: traces, layout: {} }) });
  }

  if (numCols.length >= 2) {
    const cols = numCols.slice(0, 8);
    const z = cols.map((a) =>
      cols.map((b) => +pearsonR(getNumericCol(rows, a), getNumericCol(rows, b)).toFixed(3))
    );
    charts.push({
      type: "heatmap",
      title: "상관관계 Heatmap",
      data: JSON.stringify({
        data: [{ type: "heatmap", z, x: cols, y: cols, colorscale: "RdBu", zmin: -1, zmax: 1, text: z.map((r) => r.map((v) => v.toFixed(2))), texttemplate: "%{text}" }],
        layout: {},
      }),
    });
  }

  if (catCols.length >= 1) {
    const col = catCols[0];
    const freq: Record<string, number> = {};
    for (const r of rows) {
      const v = String(r[col] ?? "");
      freq[v] = (freq[v] ?? 0) + 1;
    }
    const sorted = Object.entries(freq).sort(([, a], [, b]) => b - a).slice(0, 15);
    charts.push({
      type: "bar",
      title: `${col} 빈도 분석`,
      data: JSON.stringify({
        data: [{ type: "bar", x: sorted.map(([k]) => k), y: sorted.map(([, v]) => v), marker: { color: "#8b5cf6" } }],
        layout: {},
      }),
    });
  }

  if (numCols.length >= 2) {
    const [x, y] = numCols;
    const xv = getNumericCol(rows, x);
    const yv = getNumericCol(rows, y);
    const n = Math.min(xv.length, yv.length);
    charts.push({
      type: "scatter",
      title: `${x} vs ${y} 산점도`,
      data: JSON.stringify({
        data: [{ type: "scatter", mode: "markers", x: xv.slice(0, n), y: yv.slice(0, n), marker: { color: "#06b6d4", opacity: 0.7, size: 5 } }],
        layout: {},
      }),
    });
  }

  if (numCols.length >= 3) {
    const dims = numCols.slice(0, 4).map((col) => ({ label: col, values: getNumericCol(rows, col) }));
    charts.push({
      type: "pairplot",
      title: "Pair Plot",
      data: JSON.stringify({
        data: [{ type: "splom", dimensions: dims, marker: { color: "#f59e0b", opacity: 0.5, size: 4 }, diagonal_visible: false }],
        layout: {},
      }),
    });
  }

  return charts;
}

// ─── 인사이트 생성 ────────────────────────────────────────────
function generateInsights(eda: EDAResult): Insight[] {
  const insights: Insight[] = [];

  const highMissing = eda.missing.filter((m) => m.missing_ratio > 20);
  if (highMissing.length) {
    insights.push({
      type: "risk",
      title: "높은 결측치 비율 감지",
      description: `${highMissing.slice(0, 3).map((m) => m.column).join(", ")} 컬럼의 결측치가 20% 이상입니다. 데이터 수집 프로세스 점검이 필요합니다.`,
    });
  }

  const outlierCols = Object.keys(eda.outliers);
  if (outlierCols.length) {
    insights.push({
      type: "pattern",
      title: "이상치 발생 컬럼 존재",
      description: `${outlierCols.slice(0, 3).join(", ")} 컬럼에서 이상치가 탐지되었습니다. 데이터 품질 검증 및 이상치 처리를 권장합니다.`,
    });
  }

  const pairs = eda.correlation.strong_pairs;
  if (pairs.length) {
    const top = pairs[0];
    insights.push({
      type: "opportunity",
      title: `${top.col_a} ↔ ${top.col_b} 강한 상관관계`,
      description: `상관계수 ${top.correlation} (${top.direction}). 이 두 변수를 활용한 예측 모델 구축을 고려하세요.`,
    });
  }

  const skewed = Object.entries(eda.distribution).filter(([, v]) => Math.abs(v.skewness) > 1);
  if (skewed.length) {
    const [col, info] = skewed[0];
    insights.push({
      type: "pattern",
      title: `${col} 분포 편향`,
      description: `왜도 ${info.skewness} (${info.shape}). 로그 변환 또는 이상치 처리로 분포 개선을 권장합니다.`,
    });
  }

  const catEntries = Object.entries(eda.categorical_freq);
  if (catEntries.length) {
    const [col, info] = catEntries[0];
    const top = info.top_values[0];
    if (top) {
      insights.push({
        type: "pattern",
        title: `${col} 상위 집중도`,
        description: `'${top.value}'가 전체의 ${top.ratio}%를 차지합니다. 핵심 세그먼트로 분석할 수 있습니다.`,
      });
    }
  }

  if (!insights.length) {
    insights.push({
      type: "action",
      title: "데이터 품질 양호",
      description: "결측치·이상치가 없는 깨끗한 데이터입니다. 머신러닝 모델링 또는 심층 분석 단계로 진행할 수 있습니다.",
    });
  }

  insights.push({
    type: "action",
    title: "추천 다음 단계",
    description: `${eda.target_candidates.join(", ")} 컬럼을 타겟으로 설정하고 회귀·분류 모델을 적용해 보세요.`,
  });

  return insights;
}
