"use client";

import Link from "next/link";
import { Footer } from "@/components/home/footer";
import { Navbar } from "@/components/home/navbar";
import { ServiceCard } from "@/components/services/service-card";
import { useSession } from "@/lib/auth-client";
import { getRoleRedirectPath } from "@/lib/auth-roles";
import { usePublicServices } from "@/lib/use-services";

export default function ServicesPage() {
  const { data: session } = useSession();
  const { services, status, errorMessage, retry } = usePublicServices();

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
              Explore active waste collection, recycling, composting, and bulk
              pickup programs available through EcoTrack.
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

        {/* Dynamic Services Grid */}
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
                    <div className="h-40 w-full bg-emerald-50" />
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
                  We couldn&apos;t reach the services catalog right now. Please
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
            ) : services.length === 0 ? (
              <div className="mx-auto max-w-xl rounded-2xl border border-emerald-100 bg-emerald-50/40 p-8 text-center">
                <h2 className="text-lg font-semibold text-zinc-900">
                  No active services published yet
                </h2>
                <p className="mt-2 text-sm text-zinc-600">
                  Active collection and recycling services have not been
                  published yet. Check back soon or create an account.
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
                {services.map((service) => (
                  <ServiceCard
                    key={service._id}
                    service={service}
                    footer={
                      <Link
                        href={pickupHref}
                        className="flex h-10 w-full items-center justify-center rounded-full bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                      >
                        Request Pickup
                      </Link>
                    }
                  />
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
