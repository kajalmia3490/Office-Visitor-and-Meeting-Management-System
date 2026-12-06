export const SESSION_STORAGE_KEY = "officeflow_session";
export const ACCESS_TOKEN_KEY = "officeflow_access_token";
export const AUTH_COOKIE_NAME = "officeflow_auth";
export const SESSION_CHANGE_EVENT = "officeflow-session-change";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: "admin" | "receptionist" | "security" | "employee" | "management";
};

export function notifySessionChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
  }
}

export function hasAuthCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((part) => part.trim().startsWith(`${AUTH_COOKIE_NAME}=1`));
}

export function isClientAuthenticated(): boolean {
  return Boolean(readAccessToken() && readSession());
}

export function readAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function readSession(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (!parsed?.email || !parsed?.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeSession(user: AuthUser, accessToken: string) {
  window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  document.cookie = `${AUTH_COOKIE_NAME}=1; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
  notifySessionChange();
}

export function clearSession() {
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  document.cookie = `${AUTH_COOKIE_NAME}=; path=/; max-age=0`;
  notifySessionChange();
}

export function toAuthUser(user: {
  _id?: string;
  id?: string;
  email: string;
  name: string;
  role: AuthUser["role"];
}): AuthUser {
  return {
    id: String(user._id ?? user.id),
    email: user.email,
    name: user.name,
    role: user.role,
  };
}
