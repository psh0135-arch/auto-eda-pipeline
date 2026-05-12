# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

CSV 파일을 업로드하면 브라우저 내에서 EDA·시각화·인사이트를 자동 생성하는 웹 앱.  
**현재 배포 형태는 프론트엔드 단독(브라우저 전용)** 이며, 백엔드(`backend/`)는 선택적 확장 모듈이다.

라이브: https://auto-eda-pipeline.netlify.app  
레포: https://github.com/psh0135-arch/auto-eda-pipeline

---

## 개발 명령어

### 프론트엔드 (`frontend/`)

```bash
cd frontend
npm install          # 최초 1회
npm run dev          # 개발 서버 → http://localhost:5173
npm run build        # 프로덕션 빌드 → dist/
npm run preview      # 빌드 결과 미리보기 → http://localhost:4174
```

> `npm run preview`는 `vite preview`로 `dist/`를 서빙한다. 스크린샷/미리보기 도구와 함께 쓸 때는 dev 서버(HMR)보다 안정적이다.

### 백엔드 (`backend/`) — 선택적

```bash
cd backend
pip install -r requirements.txt
cp ../.env.example ../.env   # OPENAI_API_KEY 입력
uvicorn main:app --reload    # → http://localhost:8000
```

백엔드가 없으면 `csvProcessor.ts`의 **규칙 기반 인사이트**로 자동 대체(fallback).

---

## 아키텍처

### 데이터 흐름 (브라우저 전용 모드)

```
File (CSV)
  → UploadZone.tsx (react-dropzone)
  → csvProcessor.ts          ← 핵심 처리 엔진 (PapaParse + 순수 JS 통계)
      ├─ buildResult()        → FileInfo + EDAResult + Chart[] + Insight[]
      ├─ computeDescribe/Missing/Outliers/Distribution/Correlation/CatFreq
      └─ generateCharts()    → Plotly figure JSON 문자열 배열
  → Dashboard.tsx (AnalysisState 관리)
      ├─ SummaryCard.tsx      (탭: 개요/결측치/이상치/분포/상관관계)
      ├─ InsightPanel.tsx     (InsightType별 카드)
      └─ ChartGrid.tsx        (Plotly lazy-loaded, 전체화면 모달)
```

### 타입 시스템

모든 공유 인터페이스는 `src/types/index.ts` **한 곳에 집중**되어 있다.  
컴포넌트·서비스에서 타입을 새로 정의하지 말고 이 파일을 import할 것.

핵심 타입 계층:
- `AnalysisResult` = `FileInfo` + `EDAResult` + `Chart[]` + `Insight[]`
- `Chart.data`는 **JSON 직렬화된 Plotly figure 문자열**이다 (렌더링 시 `JSON.parse` 필요).
- `AnalysisState`: `"idle" | "loading" | "done" | "error"` — Dashboard에서 단일 useState로 관리.

### 차트 선택 로직 (`csvProcessor.ts` > `generateCharts`)

데이터 특성에 따라 최대 6개 차트를 자동 선택:
- 수치형 컬럼 ≥ 1 → Histogram, Boxplot
- 수치형 ≥ 2 → Heatmap, Scatter
- 범주형 ≥ 1 → Bar Chart
- 수치형 ≥ 3 → Pair Plot (splom)

### 백엔드 모드 (`api.ts`)

`VITE_API_URL` 환경변수가 설정된 경우 `analyzeCSV()`가 `POST /api/analyze`로 파일을 전송한다.  
설정이 없으면 프론트엔드의 `csvProcessor.ts`가 직접 처리한다 (Dashboard.tsx는 항상 `csvProcessor.ts`만 사용하며, `api.ts`는 백엔드 연동 확장용으로 준비된 상태).

---

## 배포

- **Netlify**: `netlify.toml` 기준으로 `frontend/` 디렉토리에서 `npm run build` 실행, `frontend/dist` 배포.
- SPA 라우팅을 위한 `/*` → `/index.html` 리다이렉트 규칙 포함.
- 재배포: `netlify deploy --dir=frontend/dist --prod`

---

## 주요 설계 결정

- `plotly.js`(~4.7 MB)는 `ChartGrid.tsx`에서 `React.lazy`로 **지연 로딩**된다. 초기 번들에 포함되지 않으며, 차트가 렌더링될 때만 로드된다.
- `tsconfig.app.json`에 `strict: true`, `noUnusedLocals`, `noUnusedParameters`가 활성화되어 있다.
- Tailwind 클래스만 사용하며 별도 CSS 모듈 없음. 다크 테마 고정(`bg-[#0f0f14]`).
