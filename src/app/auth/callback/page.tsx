"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getSession } from "@/lib/auth-client";
import { getRoleRedirectPath } from "@/lib/auth-roles";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    let active = true;

    async function resolveSession() {
      const oauthError = searchParams.get("error");
      if (oauthError) {
        const description = searchParams.get("error_description");
        const target = description
          ? `/login?error=${encodeURIComponent(description)}`
          : `/login?error=${encodeURIComponent(oauthError)}`;
        router.replace(target);
        return;
      }

      const handoffCode = searchParams.get("code");
      if (handoffCode) {
        try {
          await fetch("/api/auth/exchange-handoff", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ code: handoffCode }),
          });
        } catch {
          // Fall through to getSession()
        }
      }

      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const { data } = await getSession({
            fetchOptions: { cache: "no-store" },
          });
          if (!active) return;

          if (data?.user) {
            router.replace(getRoleRedirectPath(data.user.role));
            return;
          }
        } catch {
          // Retry once before redirecting to login with error feedback
        }

        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 350));
          if (!active) return;
        }
      }

      if (active) {
        router.replace("/login?error=session_not_found");
      }
    }

    resolveSession();

    return () => {
      active = false;
    };
  }, [router, searchParams]);

  return (
    <div className="flex min-h-screen flex-1 items-center justify-center bg-zinc-50 px-4 font-sans text-zinc-950 dark:bg-black dark:text-zinc-50">
      <div className="flex flex-col items-center gap-3 text-center">
        <div
          className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-950 dark:border-zinc-700 dark:border-t-zinc-50"
          aria-hidden="true"
        />
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Completing sign-in...
        </p>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-1 items-center justify-center bg-zinc-50 px-4 font-sans text-zinc-950 dark:bg-black dark:text-zinc-50">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Completing sign-in...
          </p>
        </div>
      }
    >
      <AuthCallbackContent />
    </Suspense>
  );
}
