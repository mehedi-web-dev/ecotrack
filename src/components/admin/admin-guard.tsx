"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";

interface AdminGuardProps {
  children: ReactNode;
}

/**
 * Protects admin-only routes.
 * Unauthenticated visitors are redirected to /unauthorized.
 * Customers and operators are redirected to /forbidden.
 */
export function AdminGuard({ children }: AdminGuardProps) {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const user = session?.user;
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (isPending) return;

    if (!user) {
      router.replace("/unauthorized");
      return;
    }

    if (user.role !== "admin") {
      router.replace("/forbidden");
    }
  }, [isPending, user, router]);

  if (isPending || !user || !isAdmin) {
    return (
      <div className="flex min-h-screen flex-1 items-center justify-center bg-emerald-50/30 px-4 font-sans text-zinc-900">
        <div className="flex flex-col items-center gap-3 text-center">
          <div
            className="h-7 w-7 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-zinc-600">
            Verifying your administrator session...
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
