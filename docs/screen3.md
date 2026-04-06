# 화면 3 · 이동 경로 — 자전거 / 버스

**파일:** `app/route.tsx`  
**서비스 지역:** 서울

---

## 화면 구성

```
[AppHeader] title="이동 경로"  showBack=true

[지도 영역] — react-native-maps (현재 placeholder)
  현재 위치 마커 (파랑)  ← expo-location
  도서관 마커 (빨강)     ← libraryLat, libraryLng (화면 2에서 전달)
  자전거 대여소 마커들 (초록, 대여소별 잔여 대수 표시) ← GET /api/bikes
  운행 중 버스 마커들 (주황, 10초 갱신)               ← GET /api/buses

[공영자전거 카드] 탭으로 선택 / 선택 시 보라 테두리 + "선택됨" 배지
  가장 가까운 대여소명 · 거리
  잔여 N대 · 약 N분 이동 (⚠️ 직선 거리 기반 추정, 15km/h 기준)

[버스 카드] 탭으로 선택 / 선택 시 보라 테두리 + "선택됨" 배지
  반경 내 운행 중인 버스 번호들 (예: 7번 · 143번 · 421번)

[비교 요약]
  자전거 약 N분 | 운행 중 버스 N대 | 열람실 잔여석 N석

[안내 문구]
  ● 지도에서 주변 자전거 대여소와 버스 위치를 확인하고 이동 수단을 선택하세요

[하단 버튼 1개]
  "🚲 도서관 출발!" 또는 "🚌 도서관 출발!" (선택한 수단에 따라 이모지 변경)
  → 화면 4(arrived) 이동 (네비게이션 서비스 아님, 이동 수단 선택 기록용)
```

---

## 화면 2에서 받는 데이터 (router.params)

| 키 | 타입 | 설명 |
|----|------|------|
| `libraryId` | `string` | 도서관 ID |
| `libraryName` | `string` | 도서관 이름 |
| `libraryLat` | `string` | 도서관 위도 — 지도 마커용 |
| `libraryLng` | `string` | 도서관 경도 — 지도 마커용 |
| `seats` | `string` | 화면 2 기준 잔여 좌석 수 (GET /api/seats 로 재확인) |
| `closingTime` | `string` | 오늘 마감 시간 |
| `bookTitle` | `string` | 책 제목 (화면 4로 전달) |
| `bookIsbn` | `string` | ISBN (화면 4로 전달) |

---

## 상태(State) 목록

| state | 타입 | 초기값 | 역할 |
|-------|------|--------|------|
| `bikeStations` | `BikeStation[]` | `MOCK_BIKE_STATIONS` | 반경 내 대여소 목록 |
| `nearbyBuses` | `Bus[]` | `MOCK_NEARBY_BUSES` | 반경 내 실시간 버스 목록 |
| `selectedMode` | `'bike' \| 'bus'` | `'bike'` | 선택한 이동 수단. 화면 4의 `transportMode`로 전달 |

---

## API 연결 포인트

### `GET /api/bikes?latitude=&longitude=`

**호출 시점:** 화면 진입 시 1회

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

**각 필드 출처**

| 필드 | 출처 |
|------|------|
| `availableBikes` | 공공데이터 `15126639` `parkingBikeTotCnt` ✅ 실제 데이터 |
| `latitude` / `longitude` | 공공데이터 `15126639` ✅ 실제 데이터 |
| `distanceFromUser` | 현재 위치 + 대여소 위경도 → 하버사인 공식 계산 ✅ |
| 예상 이동 시간 | 거리 ÷ 15km/h 추정 ⚠️ 추정값 (정확도 낮음) |

> **스테이션 기반 시스템:** 공영자전거는 지정 대여소에서만 대여/반납 가능.  
> 지도 마커 = 대여소 위치, 마커 숫자 = 해당 대여소 잔여 자전거 수.

**mock 위치:** `app/route.tsx` — `MOCK_BIKE_STATIONS`

---

### `GET /api/buses?latitude=&longitude=`

**호출 시점:** 화면 진입 시 + **10초마다 폴링**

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

- 지도에 주황 마커로 표시 (실시간 이동)
- 카드에는 버스 번호 목록만 표시

**백엔드 처리:** 공공데이터 `15098533`

**mock 위치:** `app/route.tsx` — `MOCK_NEARBY_BUSES`

---

### `GET /api/seats?libraryId=`

**호출 시점:** 화면 진입 시 1회 (화면 2에서 받은 `seats` 값 재확인)

**응답**
```json
{
  "seats": 31
}
```

- 비교 요약 "열람실 잔여석 N석" 값 갱신용
- 화면 4로도 갱신된 값 전달

**백엔드 처리:** 공공데이터 `15142580`

---

## 지도 컴포넌트 (TODO)

- **라이브러리:** `react-native-maps` (미설치, 현재 placeholder UI)
- **마커 종류:**
  - 현재 위치: 파랑 원형
  - 도서관: 빨강 핀
  - 공영자전거 대여소: 초록 마커 (마커에 잔여 대수 숫자 표시)
  - 운행 중 버스: 주황 마커 (10초마다 위치 갱신)
- **초기 카메라:** 현재 위치 + 도서관이 모두 보이는 영역으로 자동 fit

---

## 화면 4로 전달하는 데이터 (router.params)

| 키 | 값 | 설명 |
|----|----|------|
| `libraryName` | params로 받은 값 | 도서관 이름 |
| `seats` | GET /api/seats 로 재확인한 값 | 도착 예정 시 잔여 좌석 |
| `closingTime` | params로 받은 값 | 오늘 마감 시간 |
| `bookTitle` | params로 받은 값 | 책 제목 |
| `bookIsbn` | params로 받은 값 | ISBN |
| `transportMode` | `selectedMode` | `'bike'` \| `'bus'` |

---

## 현재 mock 데이터 위치

| 상수/위치 | 교체 대상 |
|-----------|-----------|
| `MOCK_BIKE_STATIONS` (상수) | GET /api/bikes 응답 `bikeStations[]` |
| `MOCK_NEARBY_BUSES` (상수) | GET /api/buses 응답 `nearbyBuses[]` |
| `seats` 상태 | GET /api/seats 응답으로 갱신 (현재 params 값 그대로 사용) |
