"use client";

import { useState } from "react";
import { signIn } from "@/lib/auth-client";
import { getGoogleCallbackUrl } from "@/lib/auth";

interface GoogleSignInButtonProps {
  label?: string;
  disabled?: boolean;
  onError?: (message: string) => void;
}

export function GoogleSignInButton({
  label = "Continue with Google",
  disabled = false,
  onError,
}: GoogleSignInButtonProps) {
  const [isLoading, setIsLoading] = useState(false);

  async function handleGoogleSignIn() {
    if (disabled || isLoading) return;
    setIsLoading(true);
    onError?.("");

    try {
      const { error } = await signIn.social({
        provider: "google",
        callbackURL: getGoogleCallbackUrl(),
      });

      if (error) {
        onError?.(error.message || "Unable to start Google sign-in.");
        setIsLoading(false);
      }
    } catch {
      onError?.("Unable to connect to authentication service.");
      setIsLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleGoogleSignIn}
      disabled={disabled || isLoading}
      className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-black/[.08] bg-white px-4 text-sm font-medium text-zinc-950 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/[.145] dark:bg-zinc-900 dark:text-zinc-50 dark:hover:bg-zinc-800"
    >
      <svg
        className="h-4 w-4 shrink-0"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
        />
      </svg>
      <span>{isLoading ? "Redirecting to Google..." : label}</span>
    </button>
  );
}
