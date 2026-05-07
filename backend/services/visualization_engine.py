import io
import base64
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
from plotly.subplots import make_subplots


def generate_charts(df: pd.DataFrame) -> list[dict]:
    num_cols = list(df.select_dtypes(include="number").columns)
    cat_cols = list(df.select_dtypes(include=["object", "category"]).columns)
    date_cols = list(df.select_dtypes(include="datetime").columns)

    charts = []

    if len(num_cols) >= 1:
        charts.append(_histogram(df, num_cols[0]))

    if len(num_cols) >= 1:
        charts.append(_boxplot(df, num_cols[:6]))

    if len(num_cols) >= 2:
        charts.append(_heatmap(df, num_cols))

    if cat_cols:
        charts.append(_bar_chart(df, cat_cols[0]))

    if date_cols and num_cols:
        charts.append(_line_chart(df, date_cols[0], num_cols[0]))
    elif len(num_cols) >= 2:
        charts.append(_scatter(df, num_cols[0], num_cols[1]))

    if len(num_cols) >= 3:
        charts.append(_pairplot(df, num_cols[:4]))

    return [c for c in charts if c is not None]


def _fig_to_json(fig) -> str:
    return fig.to_json()


def _histogram(df: pd.DataFrame, col: str) -> dict:
    fig = px.histogram(
        df, x=col, nbins=30,
        title=f"{col} 분포 (Histogram)",
        color_discrete_sequence=["#6366f1"],
    )
    fig.update_layout(bargap=0.05)
    return {"type": "histogram", "title": f"{col} 분포", "data": _fig_to_json(fig)}


def _boxplot(df: pd.DataFrame, cols: list[str]) -> dict:
    fig = go.Figure()
    for col in cols:
        fig.add_trace(go.Box(y=df[col].dropna(), name=col, boxmean=True))
    fig.update_layout(title="수치형 컬럼 Boxplot (이상치 확인)")
    return {"type": "boxplot", "title": "Boxplot — 이상치 분포", "data": _fig_to_json(fig)}


def _heatmap(df: pd.DataFrame, cols: list[str]) -> dict:
    corr = df[cols].corr().round(3)
    fig = px.imshow(
        corr, text_auto=True,
        color_continuous_scale="RdBu_r",
        title="상관관계 Heatmap",
        zmin=-1, zmax=1,
    )
    return {"type": "heatmap", "title": "상관관계 Heatmap", "data": _fig_to_json(fig)}


def _bar_chart(df: pd.DataFrame, col: str) -> dict:
    vc = df[col].value_counts().head(15).reset_index()
    vc.columns = [col, "count"]
    fig = px.bar(
        vc, x=col, y="count",
        title=f"{col} 빈도 분석 (Bar Chart)",
        color_discrete_sequence=["#8b5cf6"],
    )
    return {"type": "bar", "title": f"{col} 빈도 분석", "data": _fig_to_json(fig)}


def _line_chart(df: pd.DataFrame, date_col: str, val_col: str) -> dict:
    tmp = df[[date_col, val_col]].dropna().sort_values(date_col)
    fig = px.line(tmp, x=date_col, y=val_col, title=f"{val_col} 시계열 추이 (Line Chart)")
    return {"type": "line", "title": f"{val_col} 시계열 추이", "data": _fig_to_json(fig)}


def _scatter(df: pd.DataFrame, x: str, y: str) -> dict:
    fig = px.scatter(
        df, x=x, y=y,
        title=f"{x} vs {y} (Scatter Plot)",
        trendline="ols",
        color_discrete_sequence=["#06b6d4"],
        opacity=0.7,
    )
    return {"type": "scatter", "title": f"{x} vs {y} 산점도", "data": _fig_to_json(fig)}


def _pairplot(df: pd.DataFrame, cols: list[str]) -> dict:
    fig = px.scatter_matrix(
        df[cols].dropna(),
        dimensions=cols,
        title="Pair Plot (다변량 산점도)",
        color_discrete_sequence=["#f59e0b"],
        opacity=0.5,
    )
    fig.update_traces(diagonal_visible=False)
    return {"type": "pairplot", "title": "Pair Plot", "data": _fig_to_json(fig)}
