import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { loginApi, registerApi, setUnauthorizedHandler } from '@/lib/api';
import { clearStoredToken, getStoredToken, setStoredToken } from '@/lib/storage';

interface AuthContextValue {
  token: string | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const signOut = useCallback(async () => {
    setToken(null);
    await clearStoredToken();
  }, []);

  useEffect(() => {
    let mounted = true;
    getStoredToken()
      .then((stored) => {
        if (mounted) {
          setToken(stored);
        }
      })
      .finally(() => {
        if (mounted) {
          setIsLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void signOut();
    });
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const signIn = useCallback(async (email: string, password: string) => {
    const response = await loginApi(email, password);
    await setStoredToken(response.token);
    setToken(response.token);
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    await registerApi(email, password);
  }, []);

  return (
    <AuthContext.Provider value={{ token, isLoading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
