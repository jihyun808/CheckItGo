# 화면 4 · 도착 + 독서 타이머

**파일:** `app/arrived.tsx`

---

## 화면 구성

```
[AppHeader] title="도착! 독서 모드"  showBack=true

[도착 정보 카드]  (보라 배경)
  {libraryName} 도착!
  열람실 — 현재 {seats}석 여유

[요약 배지 2개]
  잔여 좌석 {seats} | {closingTime} 오늘 마감

[독서 타이머]
  25:00 (집중 모드) / 05:00 (휴식 모드)
  📖 뽀모도로 집중 모드 | ☕ 휴식 모드
  [타이머 시작 / 일시정지 / 계속하기]
  [초기화] — 일시정지 상태일 때만 표시

[안내 문구]
  ● 귀갓길 — {stationName} {distance}m 앞 (거치 {availableSlots}대 가능)
    → transportMode === 'bike' 일 때만 표시 / GET /api/bike-return 응답
  ● 독서 완료 후 아래에 한 줄 감상을 남기면 다음 책을 추천해드려요

[독후 감상 섹션]
  ─ 로그인 상태 ─
    텍스트 입력 + → 전송 버튼 → POST /api/review 호출
    전송 완료 시: "감상을 받았어요!" 메시지로 교체
  ─ 비로그인 상태 ─
    "로그인 후 이용 가능합니다." + "로그인하기" 링크 → /login 이동
```

> **삭제된 요소:** 서가 위치 (층·열·번호 안내)  
> 정보나루는 청구기호만 제공. 물리적 서가 위치 변환 불가 (도서관별 배치 상이)

---

## 화면 3에서 받는 데이터 (router.params)

| 키 | 타입 | 설명 |
|----|------|------|
| `libraryName` | `string` | 도서관 이름 |
| `seats` | `string` | 잔여 좌석 수 |
| `closingTime` | `string` | 오늘 마감 시간 |
| `bookTitle` | `string` | 책 제목 |
| `bookIsbn` | `string` | ISBN — POST /api/review 요청에 사용 |
| `transportMode` | `string` | `'bike'` \| `'bus'` |

---

## 상태(State) 목록

| state | 타입 | 초기값 | 역할 |
|-------|------|--------|------|
| `isRunning` | `boolean` | `false` | 타이머 동작 여부 |
| `seconds` | `number` | `1500` | 타이머 남은 시간 (초) |
| `isBreak` | `boolean` | `false` | 휴식 모드 여부 |
| `reviewText` | `string` | `''` | 독후 감상 입력값 |
| `reviewSent` | `boolean` | `false` | 감상 전송 완료 여부 |

---

## 뽀모도로 타이머 로직

- 집중 모드: 1500초 (25분)
- 휴식 모드: 300초 (5분)
- `setInterval` 1초마다 `seconds` 감소
- `seconds === 0` 도달 시 → `isBreak` 토글 후 자동 재시작
- 화면 이탈 시 `clearInterval` (useEffect cleanup)
- 초기화 버튼: `isRunning === false && seconds !== 1500` 일 때만 표시

---

## API 연결 포인트

### `GET /api/bike-return?latitude=&longitude=`

**호출 조건:** `transportMode === 'bike'` 일 때만

**쿼리 파라미터:** 도서관 위치 위경도 (`libraryLat`, `libraryLng` — 화면 3에서 전달받아 화면 4에서 사용 필요. 현재 params에 없으면 추가 필요)

**응답**
```json
{
  "stationName": "도서관 앞 대여소",
  "distance": 50,
  "availableSlots": 8
}
```
- `availableSlots > 0` 인 가장 가까운 대여소 1개만 반환
- 스테이션 기반: 반납도 지정 대여소에서만 가능

**백엔드 처리:** 공공데이터 `15126639` → `availableSlots > 0` 필터 → 거리순 정렬 → 1개 반환

**mock 위치:** `app/arrived.tsx` — `MOCK_BIKE_RETURN`

---

### `POST /api/review`

**호출 조건:** 로그인 상태 + 감상 입력 후 전송 버튼 탭 시  
**인증:** `Authorization: Bearer <token>` 헤더 필요 (미인증 시 401)

> 비로그인 시 프론트에서 입력 폼을 숨기고 "로그인 후 이용 가능합니다." 안내.  
> 실제로 인증되지 않은 요청이 서버에 도달하지 않도록 프론트에서 1차 차단.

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
- `nextBooks[]` 수신 후 처리 방식은 화면 1 재진입 또는 모달 표시 — 프론트와 협의 필요
- 독서 이력 누적 기반으로 추천 정확도 향상 (백엔드에서 사용자 이력 저장 필요)

**백엔드 처리:** Claude API — 사용자의 누적 감상 이력을 context로 전달

---

## 현재 mock 데이터 위치

| 상수/위치 | 교체 대상 |
|-----------|-----------|
| `MOCK_BIKE_RETURN` (상수) | GET /api/bike-return 응답으로 교체 |
| `handleSendReview()` 내 `setReviewSent(true)` | POST /api/review 호출로 교체 |
