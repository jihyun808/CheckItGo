# 공통 컴포넌트

---

## AppHeader

**파일:** `components/app-header.tsx`

**사용 화면:** 화면 1, 2, 3, 4 전체

### Props

| Prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `title` | `string` | — | 헤더 가운데 타이틀 |
| `rightLabel` | `string` | — | 우측 보조 텍스트 (선택) |
| `onRightPress` | `() => void` | — | 우측 텍스트 탭 핸들러. 전달 시 TouchableOpacity로 감싸짐 |
| `showBack` | `boolean` | `false` | 뒤로가기 버튼 표시 여부 |
| `onBack` | `() => void` | — | 뒤로가기 커스텀 핸들러. 미전달 시 `router.back()` |

### 사용 예시

```tsx
// 화면 1 — 로그인/로그아웃 버튼 (탭 가능한 우측 라벨)
<AppHeader
  title="책잇고"
  rightLabel={isLoggedIn ? '로그아웃' : '로그인'}
  onRightPress={isLoggedIn ? logout : () => router.push('/login')}
/>

// 화면 2 — 뒤로가기 + 우측 라벨 (탭 불가)
<AppHeader title="도서관 찾기" rightLabel="소장 확인" showBack />

// 화면 3 — 뒤로가기만
<AppHeader title="이동 경로" showBack />

// 화면 4 — 뒤로가기만
<AppHeader title="도착! 독서 모드" showBack />
```

### 디자인

- 타이틀 왼쪽에 보라색(`AppColors.accent`) 세로 액센트 바
- 뒤로가기 버튼: 연보라 원형 배경 + `‹` 기호
- 레이아웃: 좌측 영역(60px) — 타이틀(중앙) — 우측 영역(60px) 3분할 구조
