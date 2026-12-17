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
    ? getRoleRedirectPath(session.user.role)
    : "/register";

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-zinc-900">
      <Navbar />

      <main className="flex-1">
        {/* Header */}
        <section className="bg-gradient-to-b from-emerald-50/70 via-white to-white py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Collection Services
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl">
              Waste Collection Services Built Around{" "}
              <span className="text-emerald-600">Active Streams</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg">
              Every service below is powered by active waste categories from our
              collection network. Schedule a pickup for any supported stream.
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
                View Category Details
              </Link>
            </div>
          </div>
        </section>

        {/* Dynamic Collection Services */}
        <section className="border-t border-emerald-100 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {status === "loading" ? (
              <div
                aria-label="Loading waste collection services"
                className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
              >
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="animate-pulse rounded-2xl border border-emerald-100 bg-emerald-50/30 p-6"
                  >
                    <div className="h-6 w-24 rounded-full bg-emerald-100" />
                    <div className="mt-5 h-6 w-2/3 rounded bg-zinc-200" />
                    <div className="mt-3 h-4 w-full rounded bg-zinc-100" />
                    <div className="mt-2 h-4 w-4/5 rounded bg-zinc-100" />
                    <div className="mt-6 h-10 w-full rounded-full bg-emerald-100/70" />
                  </div>
                ))}
              </div>
            ) : status === "error" ? (
              <div
                role="alert"
                className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50/60 p-8 text-center"
              >
                <h2 className="text-lg font-semibold text-zinc-900">
                  Unable to load collection services
                </h2>
                <p className="mt-2 text-sm text-zinc-600">
                  We couldn&apos;t reach the category service right now. Please
                  ensure the backend is running and try again.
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
                  No active collection services available yet
                </h2>
                <p className="mt-2 text-sm text-zinc-600">
                  Active waste categories have not been published yet. Create an
                  account to be notified as soon as pickups open.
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
                    className="flex flex-col justify-between rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          Pickup Service
                        </span>
                        {category.pricePerKg !== undefined ? (
                          <span className="font-mono text-xs font-semibold text-zinc-700">
                            ${category.pricePerKg.toFixed(2)} / kg
                          </span>
                        ) : null}
                      </div>

                      <h2 className="mt-4 text-xl font-semibold text-zinc-900">
                        {category.name} Collection
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                        {category.description}
                      </p>

                      {category.examples.length > 0 ? (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {category.examples.slice(0, 3).map((example) => (
                            <span
                              key={example}
                              className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700"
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
