# 공통 컴포넌트 & 화면 명세

---

## AppHeader

**파일:** `components/app-header.tsx`  
**사용 화면:** 전체 (화면 1~4, 로그인, 회원가입)

### Props

| Prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `title` | `string` | — | 헤더 가운데 타이틀 |
| `rightLabel` | `string` | — | 우측 보조 텍스트 (선택) |
| `onRightPress` | `() => void` | — | 전달 시 rightLabel이 TouchableOpacity로 감싸져 탭 가능해짐 |
| `showBack` | `boolean` | `false` | 뒤로가기 버튼 표시 여부 |
| `onBack` | `() => void` | — | 뒤로가기 커스텀 핸들러. 미전달 시 `router.back()` |

### 사용 예시

```tsx
// 화면 1 — 로그인/로그아웃 버튼 (탭 가능)
<AppHeader
  title="책잇고"
  rightLabel={isLoggedIn ? '로그아웃' : '로그인'}
  onRightPress={isLoggedIn ? logout : () => router.push('/login')}
/>

// 화면 2 — 뒤로가기 + 우측 텍스트 (탭 불가)
<AppHeader title="도서관 찾기" rightLabel="소장 확인" showBack />

// 화면 3, 4, 로그인, 회원가입 — 뒤로가기만
<AppHeader title="이동 경로" showBack />
```

### 디자인 규칙

- 타이틀 왼쪽: 보라 세로 액센트 바 (`AppColors.accent`, 4×18px)
- 뒤로가기 버튼: 연보라 원형 배경(`AppColors.lavenderbg`) + `‹` 기호
- 레이아웃: [좌 60px] — [타이틀 중앙] — [우 60px] 3분할

---

## AuthContext

**파일:** `context/auth-context.tsx`  
**적용 범위:** `app/_layout.tsx`에서 앱 전체를 `AuthProvider`로 감싸 전역 사용

### Context 값

| 키 | 타입 | 설명 |
|----|------|------|
| `isLoggedIn` | `boolean` | 현재 로그인 여부 |
| `login` | `() => void` | 로그인 처리 (현재: 상태만 변경 → JWT 저장으로 교체 필요) |
| `logout` | `() => void` | 로그아웃 처리 (현재: 상태만 변경 → 토큰 삭제로 교체 필요) |

### 사용 예시

```tsx
import { useAuth } from '@/context/auth-context';

const { isLoggedIn, login, logout } = useAuth();
```

### TODO (실제 구현 시)

- `login()`: 소셜 or 이메일 OAuth 흐름으로 교체, JWT → AsyncStorage/SecureStore 저장
- `logout()`: 토큰 삭제 + 서버 세션 만료 처리
- 앱 시작 시: AsyncStorage에서 토큰 유무 확인 → `isLoggedIn` 초기값 설정

---

## 로그인 화면

**파일:** `app/login.tsx`  
**라우트:** `/login`

### 화면 구성

```
[AppHeader] title="로그인"  showBack=true

[안내 박스 (연보라)]
  로그인하면 더 많은 기능을 이용할 수 있어요
  • 독후 감상 기록
  • 이력 기반 AI 재추천

[입력 폼]
  이메일 (email keyboard, autoCapitalize off)
  비밀번호 (secureTextEntry)
  [에러 메시지] — 빈 칸 입력 시 표시

[로그인 버튼] (보라 배경)
  → POST /api/auth/login

[회원가입 버튼] (테두리만, 배경 없음)
  → /signup 이동
```

### API 연결 포인트

**`POST /api/auth/login`** — `handleLogin()` 내부  
현재: `login()` 호출 후 `router.back()` (mock)  
교체: 실제 서버 요청 → JWT 수신 → 저장 → `login()` 호출

---

## 회원가입 화면

**파일:** `app/signup.tsx`  
**라우트:** `/signup`

### 화면 구성

```
[AppHeader] title="회원가입"  showBack=true

[타이틀 섹션]
  책잇고 시작하기
  가입 후 독후 감상 기록과 AI 재추천을 이용해보세요

[입력 폼]
  이메일 (이메일 형식 유효성 검사)
  비밀번호 (6자 이상)
  비밀번호 확인 (불일치 시 에러)
  [각 필드 하단 에러 메시지 + 에러 시 빨간 테두리]

[가입하기 버튼] (보라 배경)
  → POST /api/auth/signup

[이미 계정이 있으신가요? 로그인] → router.back()
```

### 유효성 검사 (프론트)

| 조건 | 에러 메시지 |
|------|-------------|
| 이메일 빈 칸 | 이메일을 입력해주세요. |
| 이메일 형식 오류 | 올바른 이메일 형식이 아닙니다. |
| 비밀번호 빈 칸 | 비밀번호를 입력해주세요. |
| 비밀번호 6자 미만 | 비밀번호는 6자 이상이어야 합니다. |
| 비밀번호 확인 빈 칸 | 비밀번호 확인을 입력해주세요. |
| 비밀번호 불일치 | 비밀번호가 일치하지 않습니다. |

### API 연결 포인트

**`POST /api/auth/signup`** — `handleSignup()` 내부  
현재: 유효성 검사 통과 시 `login()` 호출 후 홈(`/(tabs)`)으로 이동 (mock)  
교체: 실제 서버 요청 → 이메일 중복 에러 처리 → JWT 수신 → 저장 → `login()` 호출

**서버 에러 처리 필요 항목:**
- `EMAIL_ALREADY_EXISTS` → "이미 사용 중인 이메일입니다." 표시
