import chardet
import pandas as pd
from pathlib import Path


def parse_csv(path: Path) -> tuple[pd.DataFrame, dict]:
    raw = path.read_bytes()
    if len(raw) == 0:
        raise ValueError("빈 파일입니다.")

    detected = chardet.detect(raw[:10000])
    encoding = detected.get("encoding") or "utf-8"
    if encoding.lower() in ("ascii",):
        encoding = "utf-8"

    for enc in [encoding, "utf-8", "cp949", "euc-kr", "latin-1"]:
        try:
            text = raw.decode(enc)
            break
        except (UnicodeDecodeError, LookupError):
            continue
    else:
        raise ValueError("파일 인코딩을 인식할 수 없습니다.")

    delimiter = _detect_delimiter(text)

    from io import StringIO
    df = pd.read_csv(StringIO(text), sep=delimiter, engine="python")

    if df.empty or len(df.columns) == 0:
        raise ValueError("헤더가 없거나 데이터가 비어 있습니다.")

    df = _infer_types(df)

    meta = {
        "filename": path.name,
        "encoding": enc,
        "delimiter": delimiter,
        "rows": int(len(df)),
        "columns": int(len(df.columns)),
        "column_names": list(df.columns),
        "memory_mb": round(df.memory_usage(deep=True).sum() / 1024 / 1024, 3),
        "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
        "numeric_cols": list(df.select_dtypes(include="number").columns),
        "categorical_cols": list(df.select_dtypes(include=["object", "category"]).columns),
        "datetime_cols": list(df.select_dtypes(include="datetime").columns),
        "duplicate_rows": int(df.duplicated().sum()),
        "missing_summary": {
            col: {
                "count": int(df[col].isna().sum()),
                "ratio": round(df[col].isna().mean() * 100, 2),
            }
            for col in df.columns
            if df[col].isna().any()
        },
    }

    return df, meta


def _detect_delimiter(text: str) -> str:
    first_line = text.split("\n")[0]
    candidates = {",": 0, "\t": 0, ";": 0, "|": 0}
    for sep in candidates:
        candidates[sep] = first_line.count(sep)
    return max(candidates, key=candidates.get)


def _infer_types(df: pd.DataFrame) -> pd.DataFrame:
    for col in df.columns:
        if df[col].dtype == object:
            try:
                df[col] = pd.to_datetime(df[col], infer_datetime_format=True)
                continue
            except (ValueError, TypeError):
                pass
            try:
                converted = pd.to_numeric(df[col].str.replace(",", ""), errors="raise")
                df[col] = converted
            except (ValueError, AttributeError):
                pass
    return df
