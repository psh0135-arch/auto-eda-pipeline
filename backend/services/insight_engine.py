import os
import json
from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()


async def generate_insights(eda_result: dict, charts: list[dict]) -> list[dict]:
    api_key = os.getenv("OPENAI_API_KEY", "")
    if not api_key:
        return _rule_based_insights(eda_result)

    try:
        client = AsyncOpenAI(api_key=api_key)
        summary = _build_summary(eda_result)

        response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "당신은 데이터 분석 전문가입니다. "
                        "EDA 결과를 바탕으로 비즈니스 관점의 인사이트를 한국어로 제공합니다. "
                        "반드시 JSON 배열로만 응답하세요. "
                        "각 항목: {\"type\": \"pattern|risk|opportunity|action\", \"title\": \"...\", \"description\": \"...\"}"
                    ),
                },
                {
                    "role": "user",
                    "content": f"다음 EDA 결과를 분석하여 핵심 인사이트 5~7개를 JSON 배열로 반환하세요:\n\n{summary}",
                },
            ],
            temperature=0.3,
            max_tokens=1000,
            response_format={"type": "json_object"},
        )

        raw = response.choices[0].message.content
        parsed = json.loads(raw)
        if isinstance(parsed, list):
            return parsed
        for v in parsed.values():
            if isinstance(v, list):
                return v
        return _rule_based_insights(eda_result)

    except Exception:
        return _rule_based_insights(eda_result)


def _build_summary(eda: dict) -> str:
    parts = []

    if eda.get("missing"):
        top = eda["missing"][:3]
        parts.append("결측치: " + ", ".join(f"{m['column']}({m['missing_ratio']}%)" for m in top))

    if eda.get("outliers"):
        cols = list(eda["outliers"].keys())[:3]
        parts.append("이상치 컬럼: " + ", ".join(cols))

    if eda.get("correlation", {}).get("strong_pairs"):
        pairs = eda["correlation"]["strong_pairs"][:3]
        parts.append("강한 상관관계: " + ", ".join(
            f"{p['col_a']}↔{p['col_b']}({p['correlation']})" for p in pairs
        ))

    if eda.get("distribution"):
        skewed = [k for k, v in eda["distribution"].items() if v["shape"] != "normal"][:3]
        if skewed:
            parts.append("편향 분포 컬럼: " + ", ".join(skewed))

    if eda.get("categorical_freq"):
        for col, info in list(eda["categorical_freq"].items())[:2]:
            top = info["top_values"][0] if info["top_values"] else None
            if top:
                parts.append(f"{col} 최빈값: {top['value']}({top['ratio']}%)")

    return "\n".join(parts) if parts else "기본 EDA 완료"


def _rule_based_insights(eda: dict) -> list[dict]:
    insights = []

    missing_list = eda.get("missing", [])
    high_missing = [m for m in missing_list if m["missing_ratio"] > 20]
    if high_missing:
        cols = ", ".join(m["column"] for m in high_missing[:3])
        insights.append({
            "type": "risk",
            "title": "높은 결측치 비율 감지",
            "description": f"{cols} 컬럼의 결측치가 20% 이상입니다. 데이터 수집 프로세스 점검이 필요합니다.",
        })

    outlier_cols = list(eda.get("outliers", {}).keys())
    if outlier_cols:
        insights.append({
            "type": "pattern",
            "title": "이상치 발생 컬럼 존재",
            "description": f"{', '.join(outlier_cols[:3])} 컬럼에서 이상치가 탐지되었습니다. 데이터 품질 검증 및 이상치 처리를 권장합니다.",
        })

    strong_pairs = eda.get("correlation", {}).get("strong_pairs", [])
    if strong_pairs:
        top = strong_pairs[0]
        insights.append({
            "type": "opportunity",
            "title": f"{top['col_a']} ↔ {top['col_b']} 강한 상관관계",
            "description": f"상관계수 {top['correlation']} — {top['direction']}. 이 두 변수를 활용한 예측 모델 구축을 고려하세요.",
        })

    dist = eda.get("distribution", {})
    skewed = [(k, v) for k, v in dist.items() if abs(v["skewness"]) > 1]
    if skewed:
        col, info = skewed[0]
        insights.append({
            "type": "pattern",
            "title": f"{col} 분포 편향",
            "description": f"왜도 {info['skewness']} — {info['shape']}. 로그 변환 또는 이상치 처리로 분포 개선을 권장합니다.",
        })

    cat_freq = eda.get("categorical_freq", {})
    for col, info in list(cat_freq.items())[:1]:
        if info["top_values"]:
            top_val = info["top_values"][0]
            insights.append({
                "type": "pattern",
                "title": f"{col} 상위 집중도",
                "description": f"'{top_val['value']}'가 전체의 {top_val['ratio']}%를 차지합니다. 집중 리스크 또는 핵심 세그먼트로 분석할 수 있습니다.",
            })

    if not insights:
        insights.append({
            "type": "action",
            "title": "데이터 구조 정상",
            "description": "데이터 품질이 양호합니다. 머신러닝 모델링 또는 심층 분석 단계로 진행할 수 있습니다.",
        })

    return insights
