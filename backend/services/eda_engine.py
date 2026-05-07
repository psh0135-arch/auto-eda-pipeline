import numpy as np
import pandas as pd
from scipy import stats


def run_eda(df: pd.DataFrame) -> dict:
    return {
        "describe": _describe(df),
        "missing": _missing(df),
        "outliers": _outliers(df),
        "distribution": _distribution(df),
        "correlation": _correlation(df),
        "categorical_freq": _categorical_freq(df),
        "target_candidates": _target_candidates(df),
    }


def _describe(df: pd.DataFrame) -> dict:
    num_df = df.select_dtypes(include="number")
    if num_df.empty:
        return {}
    desc = num_df.describe().round(4)
    return desc.to_dict()


def _missing(df: pd.DataFrame) -> list[dict]:
    result = []
    for col in df.columns:
        count = int(df[col].isna().sum())
        if count > 0:
            result.append({
                "column": col,
                "missing_count": count,
                "missing_ratio": round(df[col].isna().mean() * 100, 2),
            })
    return sorted(result, key=lambda x: x["missing_ratio"], reverse=True)


def _outliers(df: pd.DataFrame) -> dict:
    num_cols = df.select_dtypes(include="number").columns
    result = {}
    for col in num_cols:
        series = df[col].dropna()
        if len(series) < 4:
            continue

        q1, q3 = series.quantile([0.25, 0.75])
        iqr = q3 - q1
        iqr_count = int(((series < q1 - 1.5 * iqr) | (series > q3 + 1.5 * iqr)).sum())

        z_scores = np.abs(stats.zscore(series))
        z_count = int((z_scores > 3).sum())

        if iqr_count > 0 or z_count > 0:
            result[col] = {
                "iqr_outliers": iqr_count,
                "zscore_outliers": z_count,
                "lower_fence": round(float(q1 - 1.5 * iqr), 4),
                "upper_fence": round(float(q3 + 1.5 * iqr), 4),
            }
    return result


def _distribution(df: pd.DataFrame) -> dict:
    num_cols = df.select_dtypes(include="number").columns
    result = {}
    for col in num_cols:
        series = df[col].dropna()
        if len(series) < 3:
            continue
        skew = round(float(series.skew()), 4)
        kurt = round(float(series.kurtosis()), 4)
        result[col] = {
            "skewness": skew,
            "kurtosis": kurt,
            "shape": "right-skewed" if skew > 1 else "left-skewed" if skew < -1 else "normal",
        }
    return result


def _correlation(df: pd.DataFrame) -> dict:
    num_df = df.select_dtypes(include="number")
    if num_df.shape[1] < 2:
        return {}
    corr = num_df.corr().round(4)

    strong_pairs = []
    cols = corr.columns.tolist()
    for i in range(len(cols)):
        for j in range(i + 1, len(cols)):
            val = float(corr.iloc[i, j])
            if abs(val) >= 0.5:
                strong_pairs.append({
                    "col_a": cols[i],
                    "col_b": cols[j],
                    "correlation": val,
                    "direction": "양의 상관관계" if val > 0 else "음의 상관관계",
                })

    strong_pairs.sort(key=lambda x: abs(x["correlation"]), reverse=True)

    return {
        "matrix": corr.to_dict(),
        "strong_pairs": strong_pairs[:10],
    }


def _categorical_freq(df: pd.DataFrame) -> dict:
    cat_cols = df.select_dtypes(include=["object", "category"]).columns
    result = {}
    for col in cat_cols:
        vc = df[col].value_counts().head(10)
        result[col] = {
            "unique_count": int(df[col].nunique()),
            "top_values": [
                {"value": str(k), "count": int(v), "ratio": round(v / len(df) * 100, 2)}
                for k, v in vc.items()
            ],
        }
    return result


def _target_candidates(df: pd.DataFrame) -> list[str]:
    candidates = []
    num_cols = df.select_dtypes(include="number").columns
    keywords = ["sales", "revenue", "price", "score", "target", "label",
                "매출", "수익", "점수", "가격", "결과", "목표"]
    for col in num_cols:
        if any(kw in col.lower() for kw in keywords):
            candidates.append(col)
    if not candidates and len(num_cols) > 0:
        candidates.append(num_cols[-1])
    return candidates
