"use client";

import Link from "next/link";
import { ErrorPageShell } from "@/components/ui/error-page-shell";
import { useSession } from "@/lib/auth-client";
import { getRoleRedirectPath } from "@/lib/auth-roles";

export default function UnauthorizedPage() {
  const { data: session } = useSession();
  const dashboardHref = session?.user
    ? getRoleRedirectPath(session.user.role)
    : null;

  return (
    <ErrorPageShell
      code="401"
      badge="Sign In Required"
      title="Authentication required"
      description="You need to sign in with an authorized EcoTrack account to access this protected page."
      actions={
        <>
          {dashboardHref ? (
            <Link
              href={dashboardHref}
              className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Go to My Dashboard
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Sign In
            </Link>
          )}
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-full border border-emerald-200 bg-white px-6 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
          >
            Return Home
          </Link>
        </>
      }
    />
  );
}
