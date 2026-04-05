# 화면 1 · 홈 — 기분 입력 + AI 책 추천

**파일:** `app/(tabs)/index.tsx`

---

## 화면 구성

```
[AppHeader] title="책잇고"  rightLabel="로그인"|"로그아웃"  onRightPress → /login or logout()

[moodCard]
  지금 어떤 기분이에요?
  [감정 칩 × 6] 지처있어 / 설레는 / 심심해 / 성장하고파 / 우울해 / 짜릿한거
  [텍스트 입력 + → 버튼]

[resultCard]
  [AI 추천 이유 박스]
  [도서 카드 × 3]  표지색 | 제목 / 저자·장르 / 태그칩

[하단 고정 버튼] 도서관에서 찾기 → 화면 2 이동
```

---

## 상태(State) 목록

| state | 타입 | 역할 |
|-------|------|------|
| `selectedEmotion` | `string` | 선택된 감정 칩 id. API 요청의 `emotion` 값 |
| `freeText` | `string` | 자유 텍스트 입력값. API 요청의 `freeText` 값 |
| `reason` | `string` | AI 추천 이유 텍스트. API 응답의 `reason` 필드 |
| `selectedBook` | `Book` | 선택된 책. 화면 2로 전달되는 데이터 |

---

## API 연결 포인트

### `POST /api/recommend`

**호출 위치:** `handleSubmitText()` 함수 내부

**호출 조건:** 텍스트 입력 후 `→` 버튼 또는 키보드 Send 키 입력 시

**요청 Body**
```json
{
  "emotion": "tired",
  "freeText": "요즘 회사가 너무 힘들어요"
}
```

- `emotion`: `selectedEmotion` 상태값 (EMOTIONS 배열의 id)
- `freeText`: 자유 텍스트 입력값. 비어있을 수 있음

**응답**
```json
{
  "reason": "지처있을 때 읽으면 마음이 스르르 풀리는 소설 3권 골랐어요.",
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

**프론트 처리**
```ts
// handleSubmitText() 안의 mock 로직을 아래로 교체
const res = await fetch('/api/recommend', {
  method: 'POST',
  body: JSON.stringify({ emotion: selectedEmotion, freeText }),
});
const data = await res.json();
setReason(data.reason);
setBooks(data.books); // books 상태 추가 필요
```

> `coverColor` 포함 여부는 백엔드와 협의 필요.
> 없을 경우 프론트에서 isbn 해시값 기반으로 색상 고정 가능.

---

## 화면 2로 전달하는 데이터 (router.params)

| 키 | 값 | 설명 |
|----|----|------|
| `bookTitle` | `selectedBook.title` | 책 제목 |
| `bookAuthor` | `selectedBook.author` | 저자 |
| `bookIsbn` | `selectedBook.isbn` | ISBN — 화면 2의 정보나루 API 조회 키 |

---

## 공통 컴포넌트 사용

| 컴포넌트 | Props | 비고 |
|----------|-------|------|
| `AppHeader` | `title="책잇고" rightLabel onRightPress` | 로그인 상태에 따라 "로그인" / "로그아웃" 표시 |

→ 상세: [docs/components.md](components.md)

---

## 현재 mock 데이터 위치

| 상수 | 교체 대상 |
|------|-----------|
| `MOCK_BOOKS` | API 응답 `books[]` |
| `DEFAULT_REASON` | API 응답 `reason` |
| `handleSubmitText` 내 `setReason(...)` | 실제 API 호출로 교체 |
