# 🔍 AutoEDA Insight Pipeline

> CSV 업로드 한 번으로 데이터 구조 이해부터 시각화·인사이트까지 자동 생성하는 웹 기반 분석 시스템

[![Netlify Status](https://api.netlify.com/api/v1/badges/auto-eda-pipeline/deploy-status)](https://auto-eda-pipeline.netlify.app)
![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss)

---

## 🌐 라이브 데모

**👉 [https://auto-eda-pipeline.netlify.app](https://auto-eda-pipeline.netlify.app)**

---

## 📌 프로젝트 소개

**AutoEDA Insight Pipeline**은 비전문가도 전문가 수준의 데이터 분석을 빠르게 수행할 수 있도록 설계된 **브라우저 기반 CSV 자동 분석 시스템**입니다.

별도 서버 설치 없이 CSV 파일을 업로드하는 순간, 다음 과정이 자동으로 실행됩니다:

```
CSV 업로드 → 데이터 구조 파악 → EDA 실행 → 시각화 생성 → 인사이트 도출
```

---

## ✨ 주요 기능

### 📊 Feature A. 데이터 개요 자동 분석
- 행/열 수, 컬럼 목록, 메모리 사용량
- 수치형 / 범주형 / 날짜형 자동 구분
- 결측치 비율, 중복 데이터 탐지

### 🔍 Feature B. Auto EDA Engine
- 기술통계 (`describe`)
- 결측치 분석 및 시각화
- IQR / Z-score 기반 이상치 탐지
- 분포 분석 (왜도 · 첨도)
- 피어슨 상관계수 분석
- 범주형 빈도 분석

### 📈 Feature C. 자동 시각화 (6종)
| 차트 | 조건 |
|------|------|
| Histogram | 수치형 컬럼 존재 시 |
| Boxplot | 수치형 다수 시 |
| Correlation Heatmap | 수치형 2개 이상 시 |
| Bar Chart | 범주형 컬럼 존재 시 |
| Scatter Plot | 수치형 2개 이상 시 |
| Pair Plot | 수치형 3개 이상 시 |

### 💡 Feature D. 자동 인사이트 생성
- 패턴 탐지 (분포 편향, 집중도)
- 위험 요인 (결측치 과다, 이상치)
- 기회 발굴 (강한 상관관계)
- 추천 액션 (다음 분석 단계 제안)

---

## 🖥️ 스크린샷

| 업로드 화면 | 분석 결과 |
|------------|----------|
| CSV 드래그&드롭 | EDA 탭 카드 + 차트 그리드 + 인사이트 패널 |

---

## 🏗️ 기술 스택

### Frontend (브라우저 단독 실행)
| 영역 | 기술 |
|------|------|
| Framework | React 18 + Vite 5 |
| UI | Tailwind CSS |
| Chart | Plotly.js |
| CSV 파싱 | PapaParse |
| Upload | react-dropzone |

### Backend (선택적 — 로컬 실행 시)
| 영역 | 기술 |
|------|------|
| API | FastAPI |
| Data | Pandas / NumPy / SciPy |
| Visualization | Plotly |
| AI Insight | OpenAI API (gpt-4o-mini) |

---

## 📁 폴더 구조

```
auto-eda-pipeline/
│
├── frontend/                        # React 앱 (브라우저 단독 실행)
│   ├── src/
│   │   ├── components/
│   │   │   ├── UploadZone.jsx       # 드래그&드롭 업로드
│   │   │   ├── SummaryCard.jsx      # 탭형 EDA 결과 카드
│   │   │   ├── ChartGrid.jsx        # 차트 그리드 + 전체화면 모달
│   │   │   └── InsightPanel.jsx     # 인사이트 카드 (패턴/위험/기회/액션)
│   │   ├── pages/
│   │   │   └── Dashboard.jsx        # 메인 페이지
│   │   └── services/
│   │       ├── csvProcessor.js      # 브라우저 내 EDA 엔진
│   │       └── api.js               # 백엔드 API 연결 (선택)
│   └── package.json
│
├── backend/                         # FastAPI 백엔드 (선택적)
│   ├── main.py
│   └── services/
│       ├── file_parser.py
│       ├── eda_engine.py
│       ├── visualization_engine.py
│       └── insight_engine.py
│
├── netlify.toml                     # Netlify 배포 설정
├── .env.example                     # 환경변수 예시
└── README.md
```

---

## 🚀 빠른 시작

### 브라우저 전용 실행 (권장)

```bash
# 저장소 클론
git clone https://github.com/psh0135-arch/auto-eda-pipeline.git
cd auto-eda-pipeline/frontend

# 의존성 설치 및 실행
npm install
npm run dev
```

브라우저에서 `http://localhost:5173` 접속 후 CSV 파일을 업로드하면 됩니다.

### 풀스택 실행 (백엔드 포함)

```bash
# 백엔드
cd backend
pip install -r requirements.txt
cp ../.env.example ../.env    # OPENAI_API_KEY 설정
uvicorn main:app --reload

# 프론트엔드 (별도 터미널)
cd frontend
npm install
npm run dev
```

---

## 🔧 환경변수

`.env` 파일을 루트에 생성하세요:

```env
# OpenAI API Key (없으면 규칙 기반 인사이트로 자동 fallback)
OPENAI_API_KEY=sk-...

# 프론트엔드 API URL (백엔드 사용 시)
VITE_API_URL=http://localhost:8000
```

> **OpenAI API Key가 없어도** 규칙 기반 인사이트가 자동으로 제공됩니다.

---

## 📊 성능 목표

| 파일 크기 | 처리 시간 목표 |
|----------|--------------|
| 5MB 이하 | 3초 이내 |
| 50MB 이하 | 10초 이내 |

- 차트 최대 6개 자동 생성
- 인사이트 5개 이상 제공

---

## 🗺️ 로드맵

- [x] CSV 업로드 및 파싱 (UTF-8 / CP949 자동 감지)
- [x] 자동 EDA (결측치 · 이상치 · 분포 · 상관관계)
- [x] 6종 시각화 자동 생성
- [x] 규칙 기반 인사이트
- [x] Netlify 배포
- [ ] OpenAI 기반 AI 인사이트 (프론트엔드 직접 연동)
- [ ] PDF 리포트 내보내기
- [ ] Excel / Google Sheets 지원
- [ ] 다중 파일 비교 분석
- [ ] 산업별 분석 템플릿 (마케팅 / 재무 / 교육)

---

## 📄 라이선스

MIT License © 2026 [psh0135-arch](https://github.com/psh0135-arch)
