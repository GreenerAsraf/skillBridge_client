"use client";

import { useState, useEffect, useCallback } from "react";
import { createAuthClient } from "better-auth/react";
// ── Backend base URL ────────────────────────────────────────────────────
const RAW_BACKEND_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL?.trim().replace(/^["']|["']$/g, "") ||
  "https://skillbridge-backend-13s4.onrender.com"
).replace(/\/+$/, "");

const API_BASE = /^https?:\/\//i.test(RAW_BACKEND_URL)
  ? RAW_BACKEND_URL
  : `https://${RAW_BACKEND_URL}`;

const AUTH_BASE_URL = API_BASE.endsWith("/api")
  ? `${API_BASE}/auth`
  : `${API_BASE}/api/auth`;

export const betterAuthClient = createAuthClient({
  baseURL: AUTH_BASE_URL,
  fetchOptions: {
    credentials: "include",
  },
});

// ── Token helpers ───────────────────────────────────────────────────────
const TOKEN_KEY = "skillbridge_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// ── Typed helpers ───────────────────────────────────────────────────────
type AuthResult<T> = { data: T | null; error: { message: string } | null };

async function authFetch<T>(
  path: string,
  body: Record<string, unknown>
): Promise<AuthResult<T>> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });

    let json: any = null;
    const contentType = res.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      const text = await res.text();
      if (text) {
        try {
          json = JSON.parse(text);
        } catch {
          // ignore parsing error
        }
      }
    }

    if (!res.ok) {
      return {
        data: null,
        error: {
          message: json?.message || `Request failed with status ${res.status}`,
        },
      };
    }

    if (!json || !json.success) {
      return {
        data: null,
        error: {
          message: json?.message || "Invalid response format",
        },
      };
    }

    return { data: json.data as T, error: null };
  } catch (err: any) {
    return { data: null, error: { message: err.message || "Network error" } };
  }
}

// ── Sign Up ─────────────────────────────────────────────────────────────
interface SignUpPayload {
  name: string;
  email: string;
  password: string;
  role?: string;
  [key: string]: unknown;
}




interface SignUpResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
}

export const signUp = {
  email: async (payload: SignUpPayload): Promise<AuthResult<{ user: SignUpResponse }>> => {
    const result = await authFetch<SignUpResponse>("/api/auth/register", payload);

    if (result.data) {
      // After registration, auto-login to get a token
      const loginResult = await authFetch<{ token: string; user: SignUpResponse }>(
        "/api/auth/login",
        { email: payload.email, password: payload.password }
      );

      if (loginResult.data) {
        setToken(loginResult.data.token);
        return { data: { user: loginResult.data.user }, error: null };
      }

      // Registration succeeded but auto-login failed — still success
      return { data: { user: result.data }, error: null };
    }

    return { data: null, error: result.error };
  },
};

// ── Sign In ─────────────────────────────────────────────────────────────
interface SignInPayload {
  email: string;
  password: string;
  [key: string]: unknown;
}

interface SignInResponse {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    status: string;
  };
}

export const signIn = {
  email: async (payload: SignInPayload): Promise<AuthResult<{ user: SignInResponse["user"] }>> => {
    const result = await authFetch<SignInResponse>("/api/auth/login", payload);

    if (result.data) {
      setToken(result.data.token);
      return { data: { user: result.data.user }, error: null };
    }

    return { data: null, error: result.error };
  },
  google: async (redirectPath?: string) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const safeRedirect =
      redirectPath && redirectPath.startsWith("/") && !redirectPath.startsWith("//")
        ? redirectPath
        : "/dashboard";
    return betterAuthClient.signIn.social({
      provider: "google",
      callbackURL: `${origin}${safeRedirect}`,
    });
  },
};

// ── Sign Out ────────────────────────────────────────────────────────────
export async function signOut() {
  removeToken();
  try {
    await betterAuthClient.signOut();
  } catch {
    // ignore if no better-auth cookie session exists
  }
}

// ── useSession hook (supports both JWT and better-auth cookie sessions) ─
interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  [key: string]: unknown;
}

export function useSession() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [isPending, setIsPending] = useState(true);

  const fetchMe = useCallback(async () => {
    const token = getToken();

    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include",
      });

      if (!res.ok) {
        let message = `Request failed with status ${res.status}`
        try {
          const json = await res.json()
          if (json?.message) message = json.message
        } catch {
          // ignore parse errors
        }
        if (token) removeToken()
        setUser(null)
        if (typeof window !== 'undefined' && /blocked|banned/i.test(message)) {
          window.sessionStorage.setItem('skillbridge_auth_error', message)
        }
      } else {
        const json = await res.json()
        const sessionUser = json.data as SessionUser
        if (sessionUser.status === 'BANNED' || sessionUser.status === 'BLOCKED') {
          removeToken()
          setUser(null)
          if (typeof window !== 'undefined') {
            window.sessionStorage.setItem(
              'skillbridge_auth_error',
              'Your account has been blocked. Please contact support.'
            )
          }
          return
        }
        setUser(sessionUser)
      }
    } catch {
      removeToken();
      setUser(null);
    } finally {
      setIsPending(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  // Return shape compatible with existing auth-provider usage
  return {
    data: user ? { user } : null,
    isPending,
    refetch: fetchMe,
  };
}
