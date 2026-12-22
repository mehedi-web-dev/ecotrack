"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Footer } from "@/components/home/footer";
import { Navbar } from "@/components/home/navbar";
import { useSession } from "@/lib/auth-client";
import { getRoleRedirectPath } from "@/lib/auth-roles";
import type { WasteCategory } from "@/lib/categories";
import { useCategories } from "@/lib/use-categories";

export default function WasteCategoriesPage() {
  const { data: session } = useSession();
  const { categories, status, errorMessage, retry } = useCategories();
  const [selectedCategory, setSelectedCategory] =
    useState<WasteCategory | null>(null);

  const pickupHref = session?.user
    ? session.user.role === "customer"
      ? "/dashboard/request-pickup"
      : getRoleRedirectPath(session.user.role)
    : "/register";

  useEffect(() => {
    if (!selectedCategory) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedCategory(null);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedCategory]);

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-zinc-900">
      <Navbar />

      <main className="flex-1">
        {/* Header */}
        <section className="bg-gradient-to-b from-emerald-50/70 via-white to-white py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Waste Categories
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl">
              Accepted Waste Streams &amp;{" "}
              <span className="text-emerald-600">Sorting Guide</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg">
              Browse active waste categories fetched directly from EcoTrack.
              Select any category to inspect accepted items and pricing details.
            </p>
          </div>
        </section>

        {/* Dynamic Category Cards */}
        <section className="border-t border-emerald-100 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {status === "loading" ? (
              <div
                aria-label="Loading waste categories"
                className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
              >
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="animate-pulse overflow-hidden rounded-2xl border border-emerald-100 bg-white"
                  >
                    <div className="h-44 w-full bg-emerald-50" />
                    <div className="p-6">
                      <div className="h-5 w-2/3 rounded bg-zinc-200" />
                      <div className="mt-3 h-4 w-full rounded bg-zinc-100" />
                      <div className="mt-2 h-4 w-4/5 rounded bg-zinc-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : status === "error" ? (
              <div
                role="alert"
                className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50/60 p-8 text-center"
              >
                <h2 className="text-lg font-semibold text-zinc-900">
                  Unable to load waste categories
                </h2>
                <p className="mt-2 text-sm text-zinc-600">
                  The category catalog could not be reached right now. Please
                  check that the backend is running and try again.
                </p>
                {errorMessage ? (
                  <p className="mt-1 font-mono text-xs text-zinc-500">
                    {errorMessage}
                  </p>
                ) : null}
                <button
                  type="button"
                  onClick={retry}
                  className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
                >
                  Retry
                </button>
              </div>
            ) : categories.length === 0 ? (
              <div className="mx-auto max-w-xl rounded-2xl border border-emerald-100 bg-emerald-50/40 p-8 text-center">
                <h2 className="text-lg font-semibold text-zinc-900">
                  No active waste categories found
                </h2>
                <p className="mt-2 text-sm text-zinc-600">
                  There are currently no published waste categories. Create an
                  account to be notified when new categories go live.
                </p>
                <Link
                  href={pickupHref}
                  className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
                >
                  Request Pickup
                </Link>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((category) => (
                  <article
                    key={category.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
                  >
                    {/* Category Image or Fallback Visual */}
                    <div className="relative h-44 w-full bg-gradient-to-br from-emerald-50 to-teal-50">
                      {category.image ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={category.image}
                          alt={category.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-emerald-700">
                          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-xs">
                            <svg
                              className="h-6 w-6"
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
                          <span className="text-xs font-medium text-emerald-800/80">
                            Verified Recycling Stream
                          </span>
                        </div>
                      )}

                      {category.pricePerKg !== undefined ? (
                        <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 font-mono text-xs font-semibold text-emerald-800 shadow-xs">
                          ${category.pricePerKg.toFixed(2)} / kg
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <h2 className="text-xl font-semibold text-zinc-900">
                          {category.name}
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                          {category.description}
                        </p>

                        {category.examples.length > 0 ? (
                          <div className="mt-4">
                            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                              Accepted Examples
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {category.examples.map((example) => (
                                <span
                                  key={example}
                                  className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                                >
                                  {example}
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : null}
                      </div>

                      <div className="mt-6 flex items-center gap-3 border-t border-zinc-100 pt-4">
                        <button
                          type="button"
                          onClick={() => setSelectedCategory(category)}
                          className="inline-flex h-10 flex-1 items-center justify-center rounded-full border border-emerald-200 bg-white px-4 text-sm font-medium text-emerald-800 transition-colors hover:bg-emerald-50"
                        >
                          View Details
                        </button>
                        <Link
                          href={pickupHref}
                          className="inline-flex h-10 flex-1 items-center justify-center rounded-full bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                        >
                          Request Pickup
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Category Details Modal */}
      {selectedCategory ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="category-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs"
          onClick={() => setSelectedCategory(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {selectedCategory.image ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={selectedCategory.image}
                alt={selectedCategory.name}
                className="h-48 w-full object-cover"
              />
            ) : null}

            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    Category Details
                  </span>
                  <h2
                    id="category-modal-title"
                    className="mt-3 text-2xl font-bold text-zinc-900"
                  >
                    {selectedCategory.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  aria-label="Close details"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                >
                  ✕
                </button>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-zinc-600 sm:text-base">
                {selectedCategory.description}
              </p>

              {selectedCategory.pricePerKg !== undefined ||
              selectedCategory.pointsPerUnit !== undefined ? (
                <div className="mt-5 flex flex-wrap gap-3">
                  {selectedCategory.pricePerKg !== undefined ? (
                    <div className="rounded-xl bg-emerald-50 px-4 py-2.5">
                      <p className="text-xs text-emerald-700">Price per kg</p>
                      <p className="font-mono text-base font-bold text-emerald-900">
                        ${selectedCategory.pricePerKg.toFixed(2)} / kg
                      </p>
                    </div>
                  ) : null}
                  {selectedCategory.pointsPerUnit !== undefined ? (
                    <div className="rounded-xl bg-emerald-50 px-4 py-2.5">
                      <p className="text-xs text-emerald-700">Eco-Rewards</p>
                      <p className="font-mono text-base font-bold text-emerald-900">
                        {selectedCategory.pointsPerUnit} pts
                        {selectedCategory.unit
                          ? ` / ${selectedCategory.unit}`
                          : ""}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {selectedCategory.examples.length > 0 ? (
                <div className="mt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Accepted Waste Examples
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedCategory.examples.map((example) => (
                      <span
                        key={example}
                        className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800"
                      >
                        {example}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={pickupHref}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  Request Pickup
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="inline-flex h-11 items-center justify-center rounded-full border border-zinc-200 px-5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <Footer />
    </div>
  );
}
