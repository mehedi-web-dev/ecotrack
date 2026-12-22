"use client";

import Link from "next/link";
import { Footer } from "@/components/home/footer";
import { Navbar } from "@/components/home/navbar";
import { useSession } from "@/lib/auth-client";
import { getRoleRedirectPath } from "@/lib/auth-roles";
import { useCategories } from "@/lib/use-categories";

export default function ServicesPage() {
  const { data: session } = useSession();
  const { categories, status, errorMessage, retry } = useCategories();

  const pickupHref = session?.user
    ? session.user.role === "customer"
      ? "/dashboard/request-pickup"
      : getRoleRedirectPath(session.user.role)
    : "/register";

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-zinc-900">
      <Navbar />

      <main className="flex-1">
        {/* Header */}
        <section className="bg-gradient-to-b from-emerald-50/70 via-white to-white py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              EcoTrack Services
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl">
              Smart Waste &amp; Recycling{" "}
              <span className="text-emerald-600">Services</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg">
              Explore our doorstep waste collection and recycling pickup
              services powered by active EcoTrack waste categories.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3.5 sm:flex-row">
              <Link
                href={pickupHref}
                className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-7 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                Request Pickup
              </Link>
              <Link
                href="/waste-categories"
                className="inline-flex h-11 items-center justify-center rounded-full border border-emerald-200 bg-white px-7 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
              >
                View Waste Categories
              </Link>
            </div>
          </div>
        </section>

        {/* Dynamic Waste Collection Services Grid */}
        <section className="border-t border-emerald-100 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {status === "loading" ? (
              <div
                aria-label="Loading EcoTrack services"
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
                  Unable to load services
                </h2>
                <p className="mt-2 text-sm text-zinc-600">
                  We couldn&apos;t reach the waste categories catalog right now.
                  Please ensure the backend is running and try again.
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
                  No active collection services published yet
                </h2>
                <p className="mt-2 text-sm text-zinc-600">
                  Active waste collection categories have not been published
                  yet. Check back soon or create an account.
                </p>
                <Link
                  href={pickupHref}
                  className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
                >
                  Get Started
                </Link>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((category) => (
                  <article
                    key={category.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
                  >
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
                            Collection &amp; Recycling Service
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
                        <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                          Pickup Service
                        </span>
                        <h2 className="mt-2.5 text-xl font-semibold text-zinc-900">
                          {category.name}
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                          {category.description}
                        </p>

                        {category.examples.length > 0 ? (
                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {category.examples.map((example) => (
                              <span
                                key={example}
                                className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                              >
                                {example}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <div className="mt-6 border-t border-zinc-100 pt-4">
                        <Link
                          href={pickupHref}
                          className="flex h-10 w-full items-center justify-center rounded-full bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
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

      <Footer />
    </div>
  );
}
