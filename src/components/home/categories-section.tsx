"use client";

import Link from "next/link";
import { useCategories } from "@/lib/use-categories";

export function CategoriesSection() {
  const { categories, status, errorMessage, retry } = useCategories();

  return (
    <section
      id="categories"
      className="border-t border-emerald-100 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Waste Streams
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            Supported Waste Categories
          </h2>
          <p className="mt-3 text-base text-zinc-600 sm:text-lg">
            Live waste categories synced directly with our collection platform
            so you always know what can be scheduled for pickup.
          </p>
        </div>

        <div className="mt-12">
          {status === "loading" ? (
            <div
              aria-label="Loading waste categories"
              className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            >
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="animate-pulse rounded-2xl border border-emerald-100 bg-emerald-50/30 p-6"
                >
                  <div className="h-10 w-10 rounded-xl bg-emerald-100" />
                  <div className="mt-5 h-5 w-2/3 rounded bg-zinc-200" />
                  <div className="mt-3 h-4 w-full rounded bg-zinc-100" />
                  <div className="mt-2 h-4 w-4/5 rounded bg-zinc-100" />
                </div>
              ))}
            </div>
          ) : status === "error" ? (
            <div
              role="alert"
              className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50/60 p-8 text-center"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <svg
                  className="h-6 w-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                  />
                </svg>
              </div>
              <h3 className="mt-4 text-lg font-semibold text-zinc-900">
                Live categories are currently unavailable
              </h3>
              <p className="mt-2 text-sm text-zinc-600">
                We couldn&apos;t reach the category catalog right now. Please
                ensure the backend service is running and try again.
              </p>
              {errorMessage ? (
                <p className="mt-1 font-mono text-xs text-zinc-500">
                  {errorMessage}
                </p>
              ) : null}
              <button
                type="button"
                onClick={retry}
                className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
              >
                Try Again
              </button>
            </div>
          ) : categories.length === 0 ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-emerald-100 bg-emerald-50/40 p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <svg
                  className="h-6 w-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10"
                  />
                </svg>
              </div>
              <h3 className="mt-4 text-lg font-semibold text-zinc-900">
                No waste categories published yet
              </h3>
              <p className="mt-2 text-sm text-zinc-600">
                Our team is configuring active collection streams. Create an
                account to stay notified when pickups open in your area.
              </p>
              <Link
                href="/register"
                className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
              >
                Get Notified
              </Link>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((category) => (
                  <article
                    key={category.id}
                    className="group flex flex-col justify-between rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                          <svg
                            className="h-5 w-5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M7 19H4.815a1.83 1.83 0 0 1-1.57-.881 1.785 1.785 0 0 1-.004-1.784L7.196 9.5" />
                            <path d="M11 19h8.203a1.83 1.83 0 0 0 1.556-.89 1.784 1.784 0 0 0 0-1.775l-1.226-2.12" />
                            <path d="m14 16-3 3 3 3" />
                            <path d="M8.293 13.596 7.196 9.5 3.1 10.598" />
                            <path d="m9.344 5.811 1.093-1.892A1.83 1.83 0 0 1 11.985 3a1.784 1.784 0 0 1 1.546.888l3.943 6.843" />
                            <path d="m13.378 9.633 4.096 1.098 1.097-4.096" />
                          </svg>
                        </span>

                        {category.pricePerKg !== undefined ? (
                          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                            ${category.pricePerKg.toFixed(2)} / kg
                          </span>
                        ) : category.pointsPerUnit !== undefined ? (
                          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                            {category.pointsPerUnit} pts
                            {category.unit ? ` / ${category.unit}` : ""}
                          </span>
                        ) : null}
                      </div>

                      <h3 className="mt-5 text-lg font-semibold text-zinc-900">
                        {category.name}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                        {category.description}
                      </p>
                    </div>

                    <div className="mt-6 border-t border-zinc-100 pt-4">
                      <Link
                        href="/waste-categories"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 transition-colors hover:text-emerald-800"
                      >
                        View category details
                        <span aria-hidden="true">&rarr;</span>
                      </Link>
                    </div>
                  </article>
                ))}
              </div>

              <div className="text-center">
                <Link
                  href="/waste-categories"
                  className="inline-flex h-11 items-center justify-center rounded-full border border-emerald-200 bg-white px-6 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
                >
                  Explore All Waste Categories
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
