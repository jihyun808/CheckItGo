/**
 * 인증 Context — JWT 토큰 기반 인증 관리
 */

import React, { createContext, useContext, useState } from 'react';
import { setToken } from '@/services/api';

type AuthContextType = {
  isLoggedIn: boolean;
  accessToken: string | null;
  loginWithToken: (token: string) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType>({
  isLoggedIn: false,
  accessToken: null,
  loginWithToken: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const loginWithToken = (token: string) => {
    setAccessToken(token);
    setToken(token);
  };

  const logout = () => {
    setAccessToken(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider
      value={{
        isLoggedIn: accessToken !== null,
        accessToken,
        loginWithToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
