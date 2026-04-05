# 화면 4 · 도착 + 독서 타이머

**파일:** `app/arrived.tsx`
**서비스 지역:** 서울

---

## 화면 구성

```
[AppHeader] title="도착! 독서 모드"  showBack=true

[도착 정보 카드]
  {libraryName} 도착!
  열람실 — 현재 {seats}석 여유

[요약 뱃지 2개]
  잔여 좌석 {seats} | {closingTime} 오늘 마감

[독서 타이머]
  25:00
  뽀모도로 집중 모드

[안내 문구]
  ● 독서 완료 후 AI에게 한 줄 감상 남기면 다음 책 추천해드려요
  ● 귀갓길 — 가까운 따릉이 반납소 안내  (transportMode === 'bike' 일 때만)

[하단 버튼] 타이머 시작
```

> **삭제된 요소:** 서가 위치 (층·열·번호 안내)
> 정보나루가 청구기호(예: `813.6 손67아`)는 제공하지만,
> 이를 물리적 서가 위치("3층 B열")로 변환하는 표준 데이터가 없음.
> 도서관마다 서가 배치가 달라 실제 구현 불가.

---

## 화면 3에서 받는 데이터 (router.params)

| 키 | 타입 | 설명 |
|----|------|------|
| `libraryName` | `string` | 도서관 이름 |
| `seats` | `string` | 잔여 좌석 수 |
| `closingTime` | `string` | 오늘 마감 시간 |
| `bookTitle` | `string` | 책 제목 |
| `transportMode` | `string` | 이동 수단 (`'bike'` \| `'bus'`) |

---

## 상태(State) 목록

| state | 타입 | 역할 |
|-------|------|------|
| `isRunning` | `boolean` | 타이머 동작 여부 |
| `seconds` | `number` | 타이머 남은 시간 (초 단위) |
| `isBreak` | `boolean` | 휴식 모드 여부 (25분 집중 → 5분 휴식 전환) |
| `reviewText` | `string` | 독후 감상 텍스트 입력값 |

---

## 뽀모도로 타이머 로직

- 집중 모드: 25분 (1500초)
- 휴식 모드: 5분 (300초)
- `setInterval`로 1초마다 `seconds` 감소
- `seconds === 0`이면 `isBreak` 토글 후 재시작
- 화면 이탈 시 `clearInterval` (useEffect cleanup)

---

## API 연결 포인트

### 귀갓길 따릉이 반납소 — `GET /api/bike-return`

**조건:** `transportMode === 'bike'` 일 때만 표시

**호출 시점:** 화면 진입 시

**요청 Query**
```
GET /api/bike-return?latitude=37.5665&longitude=126.9780
```

**응답**
```json
{
  "stationName": "광화문역 앞",
  "distance": 50,
  "availableSlots": 8
}
```

**백엔드 처리:** 공공데이터포털 `15126639` → `availableSlots > 0` 조건 필터 후 거리순 정렬, 가장 가까운 대여소 1개 반환
- 스테이션 기반이므로 반납도 지정 대여소에서만 가능
- AI 없음, 단순 위치 기반 필터링

---

### 독후 감상 → 다음 책 추천 — `POST /api/review`

**로그인 필요:** 비로그인 시 "로그인 후 이용 가능합니다." 안내 + 로그인 링크 표시

**호출 시점:** 감상 입력 후 전송 버튼 탭 시

**요청 Body**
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

**백엔드 처리:** Claude API — 독서 이력 누적 기반으로 추천 정확도 향상

---

## 공통 컴포넌트 사용

| 컴포넌트 | Props | 비고 |
|----------|-------|------|
| `AppHeader` | `title="도착! 독서 모드" showBack` | 뒤로가기 → 화면 3으로 |

→ 상세: [docs/components.md](components.md)

---

## 현재 mock 데이터 위치

`app/arrived.tsx` 내 하드코딩 값 전체 → router.params + API 응답으로 교체
