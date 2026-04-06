# 화면 1 · 홈 — 기분 입력 + AI 책 추천

**파일:** `app/(tabs)/index.tsx`

---

## 화면 구성

```
[AppHeader] title="책잇고"
  좌측: 앱 타이틀
  우측: "로그인" (비로그인) | "로그아웃" (로그인) — 탭 가능

[moodCard]
  지금 어떤 기분이에요?
  [감정 칩 × 6] tired / excited / bored / growth / sad / thrilling
  [텍스트 입력 + → 전송 버튼]

[resultCard]
  [AI 추천 이유 박스]  ← POST /api/recommend 응답 reason
  [도서 카드 × 3]     ← POST /api/recommend 응답 books[]
    표지색 | 제목 / 저자·장르 / 태그칩

[하단 고정 버튼] "도서관에서 찾기" → 화면 2(library) 이동
```

---

## 상태(State) 목록

| state | 타입 | 초기값 | 역할 |
|-------|------|--------|------|
| `selectedEmotion` | `string` | `'tired'` | 선택된 감정 칩 id. API 요청의 `emotion` 값 |
| `freeText` | `string` | `''` | 자유 텍스트 입력값. API 요청의 `freeText` 값 |
| `reason` | `string` | mock 문자열 | AI 추천 이유. API 응답의 `reason` 필드로 교체 |
| `selectedBook` | `Book` | `MOCK_BOOKS[0]` | 선택된 책. 화면 2로 전달 |

---

## API 연결 포인트

### `POST /api/recommend`

**호출 위치:** `handleSubmitText()` 내부

**호출 조건:** 텍스트 입력 → `→` 버튼 또는 키보드 Send 키

**요청**
```json
{
  "emotion": "tired",
  "freeText": "요즘 회사가 너무 힘들어요"
}
```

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

**프론트 교체 포인트**
```ts
// handleSubmitText() 안의 mock setReason을 아래로 교체
const res = await fetch('/api/recommend', {
  method: 'POST',
  body: JSON.stringify({ emotion: selectedEmotion, freeText }),
});
const data = await res.json();
setReason(data.reason);
setBooks(data.books); // books 상태 추가 필요 (현재 MOCK_BOOKS 상수)
```

> `coverColor` 포함 여부는 백엔드와 협의 필요. 없으면 프론트에서 isbn 해시 기반 색상 자동 할당.

---

## 로그인 연동

- 로그인 상태: `useAuth().isLoggedIn` (전역 Context)
- 비로그인: 헤더 우측 "로그인" 탭 → `/login` 이동
- 로그인 중: 헤더 우측 "로그아웃" 탭 → `logout()` 호출
- 핵심 기능(추천 + 도서관 찾기)은 로그인 없이도 이용 가능

---

## 화면 2로 전달하는 데이터 (router.params)

| 키 | 값 | 설명 |
|----|----|------|
| `bookTitle` | `selectedBook.title` | 책 제목 |
| `bookAuthor` | `selectedBook.author` | 저자 |
| `bookIsbn` | `selectedBook.isbn` | ISBN — 화면 2 정보나루 조회 키 |

---

## 현재 mock 데이터 위치

| 상수/위치 | 교체 대상 |
|-----------|-----------|
| `MOCK_BOOKS` (상수) | API 응답 `books[]` |
| `DEFAULT_REASON` (상수) | API 응답 `reason` |
| `handleSubmitText()` 내 `setReason(...)` | 실제 API 호출로 교체 |
