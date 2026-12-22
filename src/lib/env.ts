const DEFAULT_API_URL = "http://localhost:5000";

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

/**
 * Public runtime configuration derived from environment variables.
 * Never place backend secrets in NEXT_PUBLIC_* variables.
 */
export const env = {
  apiUrl: normalizeBaseUrl(
    process.env.NEXT_PUBLIC_API_URL ||
      process.env.NEXT_PUBLIC_SERVER_BASE_URL ||
      DEFAULT_API_URL
  ),
} as const;
