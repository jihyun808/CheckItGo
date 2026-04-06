# 화면 2 · 도서관 찾기 — 소장 도서관 + 열람실 잔여 좌석

**파일:** `app/library.tsx`

---

## 화면 구성

```
[AppHeader] title="도서관 찾기"  showBack=true

[책 요약]
  {bookTitle} — 근처 N개 도서관에 있어요

[도서관 카드 목록 (거리 오름차순)]
  ┌────────────────────────────────────────┐
  │ 수원중앙도서관              550m       │
  │ ● 대출 가능                            │
  │ 열람실 잔여 34석 · 오늘 22:00까지     │
  └────────────────────────────────────────┘
  (선택 시 보라 테두리 — selectedLibrary)

[AI 추천 문장]
  ● 수원중앙도서관 — 가장 가깝고 잔여석도 넉넉해요

[하단 고정 버튼]
  "{selectedLibrary.name}으로 출발" → 화면 3(route) 이동
```

---

## 화면 1에서 받는 데이터 (router.params)

| 키 | 타입 | 설명 |
|----|------|------|
| `bookTitle` | `string` | 책 제목 (화면 상단 표시용) |
| `bookAuthor` | `string` | 저자 |
| `bookIsbn` | `string` | ISBN — API 요청 키 |

---

## 상태(State) 목록

| state | 타입 | 초기값 | 역할 |
|-------|------|--------|------|
| `libraries` | `Library[]` | `MOCK_LIBRARIES` | 도서관 목록. API 응답으로 교체 |
| `selectedLibrary` | `Library` | `libraries[0]` | 선택된 도서관. 화면 3으로 전달 |

---

## API 연결 포인트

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

| 값 | 배지 색상 | 표시 텍스트 |
|----|-----------|-------------|
| `available` | 초록 (`#22C55E`) | 대출 가능 |
| `loaned` | 주황 (`#F97316`) | 대출 중 |
| `loaned_return_soon` | 주황 (`#F97316`) | 대출 중 (반납 예정 {returnDate}) |

- `closingTime`: `"HH:MM"` 형식 또는 `null` (null이면 마감 시간 미표시)
- `returnDate`: `"M/D"` 형식 또는 `null`
- `distance`: 미터(m) 단위 정수 (1000m 이상은 프론트에서 자동으로 km 단위 변환)
- `libraries[]`: **거리 오름차순 정렬 후 전달** (프론트는 순서 그대로 표시)

**백엔드 처리 순서**
1. 정보나루 (`data4library.kr`) → isbn 기반 소장 도서관 목록 조회
2. 공공데이터 `15142580` → 각 도서관 열람실 잔여 좌석 조회 (병렬 호출)
3. 두 응답 결합 + 거리순 정렬
4. Claude API → `aiComment` 자연어 안내 문장 생성

---

## 화면 3으로 전달하는 데이터 (router.params)

| 키 | 값 | 설명 |
|----|----|------|
| `libraryId` | `selectedLibrary.id` | 도서관 ID |
| `libraryName` | `selectedLibrary.name` | 도서관 이름 |
| `libraryLat` | `selectedLibrary.latitude` | 도서관 위도 (지도 마커용) |
| `libraryLng` | `selectedLibrary.longitude` | 도서관 경도 (지도 마커용) |
| `seats` | `selectedLibrary.readingRoomSeats` | 현재 잔여 좌석 수 |
| `closingTime` | `selectedLibrary.closingTime` | 오늘 마감 시간 |
| `bookTitle` | params로 받은 값 | 책 제목 (화면 4까지 전달) |
| `bookIsbn` | params로 받은 값 | ISBN (화면 4 POST /api/review 에서 사용) |

---

## 현재 mock 데이터 위치

| 상수/위치 | 교체 대상 |
|-----------|-----------|
| `MOCK_LIBRARIES` (상수) | API 응답 `libraries[]` |
| `MOCK_AI_COMMENT` (상수) | API 응답 `aiComment` |
