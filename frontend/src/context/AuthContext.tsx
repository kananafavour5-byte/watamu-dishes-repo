import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { AuthUser } from "../types";
import * as authApi from "../api/auth";
import { SESSION_EXPIRED_EVENT } from "../api/client";

export interface AuthContextValue {
  user: AuthUser | null;
  isStaff: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredUser(): AuthUser | null {
  const raw = localStorage.getItem("watamu_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(readStoredUser());
  const queryClient = useQueryClient();

  const persist = useCallback((token: string, user: AuthUser) => {
    localStorage.setItem("watamu_token", token);
    localStorage.setItem("watamu_user", JSON.stringify(user));
    setUser(user);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await authApi.login(email, password);
      persist(data.token, data.user);
      return data.user;
    },
    [persist]
  );

  const register = useCallback(
    async (name: string, email: string, password: string, phone?: string) => {
      const data = await authApi.register(name, email, password, phone);
      persist(data.token, data.user);
    },
    [persist]
  );

  const logout = useCallback(() => {
    localStorage.removeItem("watamu_token");
    localStorage.removeItem("watamu_user");
    setUser(null);
    // Don't leave this person's orders cached for whoever signs in next.
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, logout);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, logout);
  }, [logout]);

  const isStaff = !!user && ["STAFF", "MANAGER", "OWNER"].includes(user.role);

  return (
    <AuthContext.Provider value={{ user, isStaff, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
