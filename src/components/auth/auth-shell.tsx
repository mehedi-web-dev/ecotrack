import Link from "next/link";
import type { ReactNode } from "react";

interface AuthShellProps {
  title: string;
  subtitle: string;
  footerPrompt: string;
  footerLinkText: string;
  footerHref: string;
  children: ReactNode;
}

export function AuthShell({
  title,
  subtitle,
  footerPrompt,
  footerLinkText,
  footerHref,
  children,
}: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-1 flex-col items-center justify-center bg-zinc-50 px-4 py-12 font-sans text-zinc-950 dark:bg-black dark:text-zinc-50 sm:px-6">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <Link
            href="/"
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-black/[.08] bg-white px-3.5 py-1.5 text-sm font-semibold tracking-tight text-zinc-950 shadow-xs transition-colors hover:bg-zinc-100 dark:border-white/[.145] dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-900"
          >
            <span
              className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400"
              aria-hidden="true"
            />
            EcoTrack
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {subtitle}
          </p>
        </div>

        <div className="rounded-2xl border border-black/[.08] bg-white p-6 shadow-xs dark:border-white/[.145] dark:bg-zinc-950 sm:p-8">
          {children}
        </div>

        <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
          {footerPrompt}{" "}
          <Link
            href={footerHref}
            className="font-medium text-zinc-950 underline-offset-4 hover:underline dark:text-zinc-50"
          >
            {footerLinkText}
          </Link>
        </p>
      </div>
    </div>
  );
}
