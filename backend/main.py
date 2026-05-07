import os
import uuid
import asyncio
from pathlib import Path

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import aiofiles

from services.file_parser import parse_csv
from services.eda_engine import run_eda
from services.visualization_engine import generate_charts
from services.insight_engine import generate_insights

app = FastAPI(title="AutoEDA Insight Pipeline", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path("tmp_uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/api/analyze")
async def analyze(file: UploadFile = File(...)):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="CSV 파일만 업로드 가능합니다.")

    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="파일 크기는 50MB 이하여야 합니다.")

    session_id = uuid.uuid4().hex
    tmp_path = UPLOAD_DIR / f"{session_id}.csv"

    try:
        async with aiofiles.open(tmp_path, "wb") as f:
            await f.write(content)

        df, parse_meta = parse_csv(tmp_path)

        eda_result = run_eda(df)

        charts = generate_charts(df)

        insights = await generate_insights(eda_result, charts)

        return JSONResponse({
            "session_id": session_id,
            "file_info": parse_meta,
            "eda": eda_result,
            "charts": charts,
            "insights": insights,
        })

    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"분석 중 오류 발생: {str(e)}")
    finally:
        if tmp_path.exists():
            tmp_path.unlink()
