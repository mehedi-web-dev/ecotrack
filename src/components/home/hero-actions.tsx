"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { getRoleRedirectPath } from "@/lib/auth-roles";

export function HeroActions() {
  const { data: session } = useSession();

  const requestPickupHref = session?.user
    ? session.user.role === "customer"
      ? "/dashboard/request-pickup"
      : getRoleRedirectPath(session.user.role)
    : "/register";

  return (
    <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
      <Link
        href={requestPickupHref}
        className="inline-flex h-12 items-center justify-center rounded-full bg-emerald-600 px-7 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-700"
      >
        Request Waste Pickup
      </Link>
      <Link
        href="/services"
        className="inline-flex h-12 items-center justify-center rounded-full border border-emerald-200 bg-white px-7 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
      >
        Explore Services
      </Link>
    </div>
  );
}
