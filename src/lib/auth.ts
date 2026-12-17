import { authClient } from "./auth-client";
import { env } from "./env";

const TOKEN_REFRESH_BUFFER_MS = 30_000;

let cachedJwtToken: string | null = null;
let cachedJwtExpMs: number | null = null;

function parseJwtExpirationMs(token: string): number | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const payload = JSON.parse(atob(padded)) as { exp?: unknown };
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

function isTokenFresh(): boolean {
  if (!cachedJwtToken) return false;
  if (cachedJwtExpMs === null) return true;
  return Date.now() + TOKEN_REFRESH_BUFFER_MS < cachedJwtExpMs;
}

/**
 * Clears the in-memory JWT cache.
 */
export function clearJwtToken(): void {
  cachedJwtToken = null;
  cachedJwtExpMs = null;
}

/**
 * Retrieves a Better Auth JWT for Express API Bearer authentication.
 * Tokens are kept only in memory and refreshed via the HttpOnly session cookie.
 */
export async function getJwtToken(forceRefresh = false): Promise<string | null> {
  if (!forceRefresh && isTokenFresh()) {
    return cachedJwtToken;
  }

  try {
    const { data, error } = await authClient.token();
    if (error || !data?.token) {
      clearJwtToken();
      return null;
    }

    cachedJwtToken = data.token;
    cachedJwtExpMs = parseJwtExpirationMs(data.token);
    return cachedJwtToken;
  } catch {
    clearJwtToken();
    return null;
  }
}

/**
 * Signs the current user out and clears any cached in-memory JWT.
 */
export async function signOutAndClear(): Promise<void> {
  clearJwtToken();
  await authClient.signOut();
}

/**
 * Builds request headers with an Authorization Bearer JWT when authenticated.
 */
export async function getAuthHeaders(
  initialHeaders?: HeadersInit,
  forceRefresh = false
): Promise<Headers> {
  const headers = new Headers(initialHeaders);
  const token = await getJwtToken(forceRefresh);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}

/**
 * Performs an authenticated fetch against the EcoTrack Express API.
 * Attaches credentials and a Better Auth JWT Bearer token, retrying once on 401.
 */
export async function apiFetch(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const url = path.startsWith("http")
    ? path
    : `${env.apiUrl}${path.startsWith("/") ? path : `/${path}`}`;

  const headers = await getAuthHeaders(init.headers);
  const response = await fetch(url, {
    ...init,
    headers,
    credentials: "include",
  });

  if (response.status === 401) {
    const refreshedHeaders = await getAuthHeaders(init.headers, true);
    if (refreshedHeaders.has("Authorization")) {
      return fetch(url, {
        ...init,
        headers: refreshedHeaders,
        credentials: "include",
      });
    }
  }

  return response;
}

/**
 * Returns the frontend callback URL used after Google OAuth sign-in.
 */
export function getGoogleCallbackUrl(): string {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/auth/callback`;
  }
  return "/auth/callback";
}
