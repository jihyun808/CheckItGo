/**
 * 인증 Context
 *
 * [역할]
 * - 앱 전역 로그인 상태 관리 (isLoggedIn)
 * - 비로그인 상태에서도 핵심 기능 이용 가능
 * - 로그인 시에만 독후 감상 입력 + 이력 기반 재추천 이용 가능
 *
 * [데모 버전]
 * - 실제 OAuth 없이 mock login/logout 으로 상태만 전환
 * - 실제 구현 시: 카카오/구글 소셜 로그인 + JWT 토큰 발급으로 교체
 *
 * TODO: 실제 구현 시 교체 항목
 *   - login(): 소셜 로그인 OAuth 흐름으로 교체
 *   - isLoggedIn: AsyncStorage 또는 SecureStore에서 JWT 토큰 유무로 판단
 *   - logout(): 토큰 삭제 + 서버 세션 만료 처리
 */

import React, { createContext, useContext, useState } from 'react';

type AuthContextType = {
  isLoggedIn: boolean;
  login: () => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType>({
  isLoggedIn: false,
  login: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // TODO: 앱 시작 시 AsyncStorage에서 JWT 토큰 확인 후 초기값 설정
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  return (
    <AuthContext.Provider
      value={{
        isLoggedIn,
        login: () => setIsLoggedIn(true),   // TODO: 실제 OAuth 로그인으로 교체
        logout: () => setIsLoggedIn(false),  // TODO: 토큰 삭제 + 서버 세션 만료 처리
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
