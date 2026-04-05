# 책잇고 백엔드 연동 가이드

**서비스 지역:** 서울  
**프론트엔드 스택:** Expo + React Native (expo-router)  
**현재 상태:** 프론트 데모 완성, 모든 API 호출은 mock 데이터로 대체 중

---

## 화면 흐름 & 데이터 전달 요약

```
[화면 1] 홈 (app/(tabs)/index.tsx)
  → POST /api/recommend
  → params: bookTitle, bookAuthor, bookIsbn
        ↓
[화면 2] 도서관 찾기 (app/library.tsx)
  → POST /api/libraries
  → params: libraryId, libraryName, libraryLat, libraryLng,
            seats, closingTime, bookTitle, bookIsbn
        ↓
[화면 3] 이동 경로 (app/route.tsx)
  → GET /api/bikes  (공공데이터 15126639 가공)
  → GET /api/buses  (공공데이터 15098533 가공, 10초 폴링)
  → GET /api/seats  (공공데이터 15142580 재확인)
  → params: libraryName, seats, closingTime, bookTitle, bookIsbn, transportMode
        ↓
[화면 4] 도착 + 독서 타이머 (app/arrived.tsx)
  → GET /api/bike-return  (transportMode === 'bike' 일 때만)
  → POST /api/review      (로그인 필요)

[로그인] (app/login.tsx)
  → POST /api/auth/login

[회원가입] (app/signup.tsx)
  → POST /api/auth/signup
```

---

## 엔드포인트 전체 목록

| 메서드 | 경로 | 화면 | 로그인 필요 | 설명 |
|--------|------|------|-------------|------|
| `POST` | `/api/auth/signup` | 회원가입 | ✗ | 이메일/비밀번호 회원가입 |
| `POST` | `/api/auth/login` | 로그인 | ✗ | 이메일/비밀번호 로그인 |
| `POST` | `/api/recommend` | 화면 1 | ✗ | 감정 기반 AI 책 추천 |
| `POST` | `/api/libraries` | 화면 2 | ✗ | 소장 도서관 목록 + AI 안내 문장 |
| `GET` | `/api/bikes` | 화면 3 | ✗ | 반경 내 공영자전거 대여소 목록 |
| `GET` | `/api/buses` | 화면 3 | ✗ | 반경 내 실시간 운행 버스 목록 |
| `GET` | `/api/seats` | 화면 3 | ✗ | 열람실 잔여 좌석 재확인 |
| `GET` | `/api/bike-return` | 화면 4 | ✗ | 귀갓길 자전거 반납소 조회 |
| `POST` | `/api/review` | 화면 4 | ✅ | 독후 감상 저장 + 다음 책 추천 |

---

## 인증 (Auth)

### `POST /api/auth/signup`

**요청**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**응답 (성공 201)**
```json
{
  "accessToken": "eyJhbGci...",
  "user": {
    "id": "u-001",
    "email": "user@example.com"
  }
}
```

**응답 (에러)**
```json
{ "error": "EMAIL_ALREADY_EXISTS" }
```

---

### `POST /api/auth/login`

**요청**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**응답 (성공 200)**
```json
{
  "accessToken": "eyJhbGci...",
  "user": {
    "id": "u-001",
    "email": "user@example.com"
  }
}
```

**응답 (에러)**
```json
{ "error": "INVALID_CREDENTIALS" }
```

> **프론트 처리:** JWT를 AsyncStorage 또는 SecureStore에 저장 후 `AuthContext.login()` 호출  
> **보호된 엔드포인트:** `Authorization: Bearer <token>` 헤더로 전송

---

## 화면 1 — AI 책 추천

### `POST /api/recommend`

**호출 시점:** 감정 칩 선택 + 텍스트 입력 → 전송 버튼 탭 시

**요청**
```json
{
  "emotion": "tired",
  "freeText": "요즘 회사가 너무 힘들어요"
}
```
- `emotion`: `tired | excited | bored | growth | sad | thrilling`
- `freeText`: 자유 입력 (빈 문자열 가능)

**응답**
```json
{
  "reason": "지쳐있을 때 읽으면 마음이 스르르 풀리는 소설 3권 골랐어요.",
  "books": [
    {
      "id": "1",
      "title": "아몬드",
      "author": "손원평",
      "genre": "소설",
      "tag": "감정 치유",
      "coverColor": "#9B8EC4",
      "isbn": "9791190885379"
    }
  ]
}
```
- `coverColor`: 선택 필드. 없으면 프론트에서 isbn 해시 기반으로 대체 색상 사용
- `books[]`: 최대 3개 권장

**백엔드 처리:** Claude API (`claude-sonnet-4-6`) 사용

**mock 위치:** `app/(tabs)/index.tsx` — `MOCK_BOOKS`, `DEFAULT_REASON`

---

## 화면 2 — 도서관 찾기

### `POST /api/libraries`

**호출 시점:** 화면 진입 시 (`useEffect` 최초 1회)

**요청**
```json
{
  "isbn": "9791190885379",
  "latitude": 37.2636,
  "longitude": 127.0286
}
```
- `latitude`, `longitude`: 기기 현재 위치 (expo-location)

**응답**
```json
{
  "libraries": [
    {
      "id": "lib-001",
      "name": "수원중앙도서관",
      "distance": 550,
      "loanStatus": "available",
      "returnDate": null,
      "readingRoomSeats": 34,
      "closingTime": "22:00",
      "latitude": 37.2701,
      "longitude": 127.0312
    }
  ],
  "aiComment": "수원중앙도서관 — 가장 가깝고 잔여석도 넉넉해요"
}
```

**loanStatus 값 정의**

| 값 | 설명 |
|----|------|
| `available` | 대출 가능 (초록 배지) |
| `loaned` | 대출 중 (주황 배지) |
| `loaned_return_soon` | 대출 중, 조만간 반납 예정 (주황 배지, returnDate 표시) |

- `closingTime`: `"22:00"` 형식 또는 `null` (null이면 프론트에서 미표시)
- `returnDate`: `"4/10"` 형식 또는 `null`
- `distance`: 미터(m) 단위 정수 (1000m 이상은 프론트에서 km 변환)
- `libraries[]`: 거리 오름차순 정렬 후 전달

**백엔드 처리 순서:**
1. 정보나루 (`data4library.kr`) → isbn으로 소장 도서관 목록 조회
2. 공공데이터 `15142580` → 각 도서관 열람실 잔여 좌석 조회 (병렬 호출)
3. 두 응답 결합 + 거리순 정렬
4. Claude API → `aiComment` 문장 생성

**mock 위치:** `app/library.tsx` — `MOCK_LIBRARIES`, `MOCK_AI_COMMENT`

---

## 화면 3 — 이동 경로

### `GET /api/bikes?latitude=&longitude=`

**호출 시점:** 화면 진입 시 1회

**쿼리 파라미터:** `latitude`, `longitude` (현재 위치)

**응답**
```json
{
  "bikeStations": [
    {
      "id": "BS-001",
      "name": "광화문역 1번 출구",
      "latitude": 37.5715,
      "longitude": 126.9769,
      "distanceFromUser": 180,
      "availableBikes": 5
    }
  ]
}
```
- `distanceFromUser`: 하버사인 공식으로 계산 (현재 위치 ↔ 대여소)
- `availableBikes`: 공공데이터 `parkingBikeTotCnt` 필드 (대여소별 잔여 자전거)
- 거리 오름차순 정렬 후 전달

> **주의:** 스테이션 기반 시스템 — 지도 마커 = 대여소 위치, 마커 숫자 = 해당 대여소 잔여 대수  
> 개별 자전거 위치 추적 아님

**백엔드 처리:** 공공데이터 `15126639`

**mock 위치:** `app/route.tsx` — `MOCK_BIKE_STATIONS`

---

### `GET /api/buses?latitude=&longitude=`

**호출 시점:** 화면 진입 시 + **10초마다 폴링** (실시간 갱신)

**쿼리 파라미터:** `latitude`, `longitude` (현재 위치)

**응답**
```json
{
  "nearbyBuses": [
    {
      "busNumber": "7",
      "latitude": 37.5710,
      "longitude": 126.9780
    }
  ]
}
```
- 지도에 주황 마커로 표시 (실시간 위치 이동)

**백엔드 처리:** 공공데이터 `15098533`

**mock 위치:** `app/route.tsx` — `MOCK_NEARBY_BUSES`

---

### `GET /api/seats?libraryId=`

**호출 시점:** 화면 진입 시 1회 (화면 2에서 받은 `seats`값 재확인용)

**응답**
```json
{
  "seats": 31
}
```

**백엔드 처리:** 공공데이터 `15142580`

---

## 화면 4 — 도착 + 독서 타이머

### `GET /api/bike-return?latitude=&longitude=`

**호출 조건:** `transportMode === 'bike'` 일 때만 호출

**쿼리 파라미터:** 도서관 위치 위경도 (화면 3에서 받은 `libraryLat`, `libraryLng`)

**응답**
```json
{
  "stationName": "도서관 앞 대여소",
  "distance": 50,
  "availableSlots": 8
}
```
- `availableSlots`: 반납 가능한 거치대 수 (`availableSlots > 0` 인 곳만 필터)
- 가장 가까운 대여소 1개만 반환

**백엔드 처리:** 공공데이터 `15126639` → `availableSlots > 0` 필터 → 거리순 정렬 → 1개 반환

**mock 위치:** `app/arrived.tsx` — `MOCK_BIKE_RETURN`

---

### `POST /api/review`

**호출 조건:** 로그인 상태에서 감상 입력 후 전송 버튼 탭 시  
**인증:** `Authorization: Bearer <token>` 필요 (미인증 시 401)

> **프론트 처리:** 비로그인 시 입력 폼 대신 "로그인 후 이용 가능합니다." 안내 + 로그인 링크 표시

**요청**
```json
{
  "bookIsbn": "9791190885379",
  "comment": "생각보다 훨씬 좋았어요"
}
```

**응답**
```json
{
  "nextBooks": [
    {
      "id": "4",
      "title": "나는 나로 살기로 했다",
      "author": "김수현",
      "genre": "에세이",
      "tag": "자기 위로",
      "coverColor": "#E8A598",
      "isbn": "9791188910205"
    }
  ]
}
```
- `nextBooks[]`: 최대 3개 권장
- 독서 이력 누적 기반 추천 정확도 향상 목적

**백엔드 처리:** Claude API — 사용자의 누적 감상 이력을 context로 전달

---

## 사용 외부 API 목록

| API | 식별자 | 용도 |
|-----|--------|------|
| Claude API (`claude-sonnet-4-6`) | Anthropic | 책 추천 (`/api/recommend`), 도서관 안내 문장 (`/api/libraries`), 독후 재추천 (`/api/review`) |
| 정보나루 도서 소장 정보 | `data4library.kr` (별도 키 발급) | 도서관별 소장 여부 + 대출 가능 여부 |
| 공공도서관 열람실 현황 | 공공데이터 `15142580` | 열람실 잔여 좌석 실시간 |
| 전국 공영자전거 실시간 | 공공데이터 `15126639` | 대여소 위치 + 잔여 대수 + 반납 가능 거치대 수 |
| 전국 초정밀 버스 위치 | 공공데이터 `15098533` | 반경 내 운행 버스 실시간 위치 |
| 카카오 Directions REST API | 카카오 개발자센터 | (미구현) 자전거·버스 정확한 경로 시간 |

---

## 제거된 기능

| 기능 | 제거 이유 |
|------|-----------|
| 서가 위치 (`/api/shelf-location`) | 정보나루는 청구기호만 제공. 물리적 서가 위치(층·열) 변환 불가 (도서관별 배치 상이) |

---

## Redis 캐싱 TTL 권장

| 데이터 | TTL | 이유 |
|--------|-----|------|
| 버스 실시간 위치 | 10초 | 프론트 폴링 주기와 동일 |
| 공영자전거 대여소 현황 | 30초 | 실시간성 요구 낮음 |
| 열람실 잔여 좌석 | 60초 | 변동 빈도 낮음 |
| 정보나루 소장 정보 | 3600초 | 변동 거의 없음 |

---

## 화면별 상세 명세

| 화면 | 파일 | 문서 |
|------|------|------|
| 공통 컴포넌트 | `components/` | [docs/components.md](docs/components.md) |
| 화면 1 · 기분 입력 + AI 추천 | `app/(tabs)/index.tsx` | [docs/screen1.md](docs/screen1.md) |
| 화면 2 · 도서관 찾기 | `app/library.tsx` | [docs/screen2.md](docs/screen2.md) |
| 화면 3 · 이동 경로 | `app/route.tsx` | [docs/screen3.md](docs/screen3.md) |
| 화면 4 · 도착 + 독서 타이머 | `app/arrived.tsx` | [docs/screen4.md](docs/screen4.md) |
