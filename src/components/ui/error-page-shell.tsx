import Link from "next/link";
import type { ReactNode } from "react";

interface ErrorPageShellProps {
  code: string;
  badge: string;
  title: string;
  description: string;
  actions: ReactNode;
}

export function ErrorPageShell({
  code,
  badge,
  title,
  description,
  actions,
}: ErrorPageShellProps) {
  return (
    <div className="flex min-h-screen flex-1 flex-col items-center justify-center bg-gradient-to-b from-emerald-50/60 via-white to-white px-4 py-12 font-sans text-zinc-900 sm:px-6">
      <div className="w-full max-w-lg rounded-3xl border border-emerald-100 bg-white p-8 text-center shadow-sm sm:p-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50/60 px-3.5 py-1 text-xs font-semibold text-emerald-800"
        >
          <span
            className="h-2 w-2 rounded-full bg-emerald-600"
            aria-hidden="true"
          />
          EcoTrack
        </Link>

        <p className="mt-6 font-mono text-5xl font-bold tracking-tight text-emerald-600 sm:text-6xl">
          {code}
        </p>

        <span className="mt-4 inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
          {badge}
        </span>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          {title}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-zinc-600 sm:text-base">
          {description}
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          {actions}
        </div>
      </div>
    </div>
  );
}
