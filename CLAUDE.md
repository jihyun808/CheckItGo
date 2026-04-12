# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**책잇고 (CheckItGo)** — 감정 기반 도서 추천 + 주변 도서관 검색 + 이동 경로 안내 풀스택 모바일/웹 앱.

## Commands

### Frontend (루트 디렉토리)

```bash
npx expo start          # Expo 개발 서버
npx expo start --web    # 웹 브라우저 실행
npx expo start --android
npx expo start --ios
expo lint               # ESLint 검사
npx expo export -p web  # 웹 정적 빌드 (vercel 배포용)
```

### EAS Build (APK)

```bash
eas build -p android --profile preview   # APK 생성
eas build -p android --profile production # AAB 생성
```

### Backend (`backend/` 디렉토리)

```bash
cd backend
npm run dev     # ts-node-dev 핫리로드 (포트 3000)
npm run build   # TypeScript → dist/ 컴파일
npm start       # 컴파일된 빌드 실행
```

### 환경변수

- **Backend** (`.env`): `ANTHROPIC_API_KEY`, `DATA4LIBRARY_API_KEY`, `PUBLIC_DATA_API_KEY`, `JWT_SECRET`, `FRONTEND_URL`
- **Frontend** (`.env.local`): `EXPO_PUBLIC_API_URL` — 미설정 시 로컬 localhost:3000 자동 fallback

## 기술 스택

| 레이어 | 기술 |
|--------|------|
| 앱 프레임워크 | React Native + Expo SDK 54, Expo Router (파일 기반 라우팅) |
| 웹 | expo-router web + React Native Web (동일 코드베이스) |
| 지도 | Leaflet + OpenStreetMap (`components/web-map.tsx`) — **웹 전용** |
| 백엔드 | Express + TypeScript (Node.js), 포트 3000 |
| DB | SQLite (`better-sqlite3`, 동기 API) — 시작 시 스키마 자동 초기화 |
| AI | Claude API (`claude-sonnet-4-6-20250514`) — `backend/src/services/claude.ts` |
| 인증 | JWT (`jsonwebtoken`) |
| 외부 API | 정보나루(도서관·대출), 공공데이터포털(열람실·자전거·버스) |
| 배포 | 프론트: Vercel (`vercel.json`) / 백엔드: Railway (`backend/railway.toml`) |

## 아키텍처

### 화면 흐름

```
홈(감정 선택/책 추천) → 도서관 찾기 → 이동 경로 → 도착/독서 모드
```

- `app/(tabs)/index.tsx` — 홈. 감정 칩 선택 시 `EMOTION_BOOKS` 하드코딩 데이터로 즉시 표시 (API 없음). 텍스트 입력만 `/api/recommend` 호출
- `app/library.tsx` — ISBN + GPS → `/api/libraries`. 백엔드 실패 시 더미 데이터 자동 fallback (데모 배너 표시)
- `app/route.tsx` — 선택 도서관 → `/api/transport`. GPS `maximumAge: 60000` (화면 전환 시 캐시 재사용)
- `app/arrived.tsx` — 독서 모드 + 포모도로 타이머. `/api/bike-return` (자전거 반납 정보) + `/api/review` (감상 제출 → 다음 책 추천)

### 핵심 파일

- **`services/api.ts`** — 모든 HTTP 호출 단일 파일. `EXPO_PUBLIC_API_URL` 환경변수 → Android 에뮬레이터 → localhost 순서로 BASE URL 결정
- **`context/auth-context.tsx`** — JWT 저장 + `useAuth()` 훅 (`token`, `login()`, `logout()`, `isLoggedIn`)
- **`constants/theme.ts`** — 앱 전체 색상 토큰
- **`components/app-header.tsx`** — 공통 헤더. `logoSource` prop 전달 시 홈 모드(로고 왼쪽), 미전달 시 일반 모드(타이틀 가운데)
- **`backend/src/services/public-api.ts`** — 외부 공공 API 호출. 실패 시 빈 배열 반환, 라우터에서 fallback 처리
- **`backend/src/services/db.ts`** — SQLite 쿼리 전담. 동기 API

### 경로 별칭

`@/*` → 레포 루트 (`tsconfig.json` 설정). 프론트엔드 코드에서 `@/components/...`, `@/services/api` 형태로 사용.

### 알려진 제약

- **지도는 웹 전용** — `web-map.tsx`에서 `Platform.OS !== 'web'`일 때 "지도는 웹에서만 지원됩니다" 안내 텍스트로 fallback 처리됨
- **정보나루 API** — 소장 여부(`hasBook`), 대출 가능 여부(`loanAvailable`)만 제공. 서가 위치(층·열·번호)는 제공 안 함
- **공공데이터 버스 API** — 간헐적 HTTP 500. 실패 시 빈 배열 반환하고 transport 라우터에서 mock 처리
