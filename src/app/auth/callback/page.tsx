"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getSession } from "@/lib/auth-client";
import { getRoleRedirectPath } from "@/lib/auth-roles";

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    let active = true;

    async function resolveSession() {
      try {
        const { data } = await getSession();
        if (!active) return;

        if (data?.user) {
          router.replace(getRoleRedirectPath(data.user.role));
          return;
        }
      } catch {
        // Fall through to login on session lookup failure
      }

      if (active) {
        router.replace("/login");
      }
    }

    resolveSession();

    return () => {
      active = false;
    };
  }, [router]);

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
