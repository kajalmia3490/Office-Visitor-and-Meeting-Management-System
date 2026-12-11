"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { apiRequest, setAccessToken } from "../api-client";
import {
  clearSession,
  readAccessToken,
  readSession,
  toAuthUser,
  writeSession,
  type AuthUser,
} from "./session";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type AuthCredentials = {
  email: string;
  password: string;
};

type RegisterPayload = AuthCredentials & {
  name: string;
  phone?: string;
};

type AuthContextValue = {
  status: AuthStatus;
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<string | null>;
  register: (payload: RegisterPayload) => Promise<string | null>;
  logout: () => Promise<void>;
};

type AuthResponse = {
  accessToken: string;
  user: {
    _id: string;
    email: string;
    name: string;
    role: AuthUser["role"];
  };
};

const AuthContext = createContext<AuthContextValue | null>(null);

function applyAuthSession(
  data: AuthResponse,
  setUser: (user: AuthUser) => void,
  setStatus: (status: AuthStatus) => void,
) {
  const nextUser = toAuthUser(data.user);
  writeSession(nextUser, data.accessToken);
  setAccessToken(data.accessToken);
  setUser(nextUser);
  setStatus("authenticated");
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      const token = readAccessToken();
      const cached = readSession();
      if (!token || !cached) {
        clearSession();
        setUser(null);
        setStatus("unauthenticated");
        return;
      }

      setAccessToken(token);
      try {
        const data = await apiRequest<{ user: AuthResponse["user"] }>("/auth/me");
        const nextUser = toAuthUser(data.user);
        writeSession(nextUser, token);
        setUser(nextUser);
        setStatus("authenticated");
      } catch {
        clearSession();
        setAccessToken(null);
        setUser(null);
        setStatus("unauthenticated");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const data = await apiRequest<AuthResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      applyAuthSession(data, setUser, setStatus);
      return null;
    } catch (error) {
      return error instanceof Error
        ? error.message
        : "Unable to sign in. Please try again.";
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    try {
      const data = await apiRequest<AuthResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      applyAuthSession(data, setUser, setStatus);
      return null;
    } catch (error) {
      return error instanceof Error
        ? error.message
        : "Unable to create account. Please try again.";
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on logout; local session is cleared either way.
    }
    clearSession();
    setAccessToken(null);
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  const value = useMemo(
    () => ({ status, user, login, register, logout }),
    [status, user, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
