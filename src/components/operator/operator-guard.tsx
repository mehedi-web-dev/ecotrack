"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { getRoleRedirectPath } from "@/lib/auth-roles";

interface OperatorGuardProps {
  children: ReactNode;
}

/**
 * Protects operator-only routes.
 * Unauthenticated visitors are redirected to /login.
 * Customers and admins are redirected to their respective dashboards.
 */
export function OperatorGuard({ children }: OperatorGuardProps) {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const user = session?.user;
  const isOperator = user?.role === "operator";

  useEffect(() => {
    if (isPending) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.role !== "operator") {
      router.replace(getRoleRedirectPath(user.role));
    }
  }, [isPending, user, router]);

  if (isPending || !user || !isOperator) {
    return (
      <div className="flex min-h-screen flex-1 items-center justify-center bg-emerald-50/30 px-4 font-sans text-zinc-900">
        <div className="flex flex-col items-center gap-3 text-center">
          <div
            className="h-7 w-7 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-zinc-600">
            Verifying your operator session...
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
