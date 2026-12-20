"use client";

import Link from "next/link";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error: _error, reset }: GlobalErrorProps) {
  void _error;

  return (
    <html lang="en">
      <body className="m-0 flex min-h-screen flex-col items-center justify-center bg-emerald-50/40 px-4 py-12 font-sans text-zinc-900 antialiased sm:px-6">
        <div className="w-full max-w-lg rounded-3xl border border-emerald-100 bg-white p-8 text-center shadow-sm sm:p-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50/60 px-3.5 py-1 text-xs font-semibold text-emerald-800">
            <span
              className="h-2 w-2 rounded-full bg-emerald-600"
              aria-hidden="true"
            />
            EcoTrack
          </span>

          <p className="mt-6 font-mono text-5xl font-bold tracking-tight text-emerald-600 sm:text-6xl">
            500
          </p>

          <span className="mt-4 inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-800">
            Unexpected Error
          </span>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            Something went wrong
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-zinc-600 sm:text-base">
            An unexpected application error occurred. Please try again or return
            to the EcoTrack homepage.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-full border border-emerald-200 bg-white px-6 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
            >
              Return Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
