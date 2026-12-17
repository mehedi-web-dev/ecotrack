"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CustomerGuard } from "@/components/dashboard/customer-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { apiFetch } from "@/lib/auth";
import { useSession } from "@/lib/auth-client";

interface ProtectedCustomerResponse {
  message?: string;
  user?: {
    id?: string;
    role?: string;
  };
}

const SUMMARY_CARDS = [
  { label: "Total Requests", helper: "All pickup requests" },
  { label: "Pending Requests", helper: "Awaiting confirmation" },
  { label: "Scheduled Pickups", helper: "Assigned to operators" },
  { label: "Completed Collections", helper: "Verified & weighed" },
  { label: "Total Waste Collected", helper: "Measured in kg" },
  { label: "Total Amount Paid", helper: "Completed settlements" },
] as const;

const STATUS_OVERVIEW_ITEMS = [
  { label: "Pending", description: "Requests awaiting review" },
  { label: "Scheduled", description: "Upcoming operator pickups" },
  { label: "Completed", description: "Finished & verified collections" },
] as const;

export default function CustomerDashboardPage() {
  const { data: session } = useSession();

  const [apiStatus, setApiStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [apiError, setApiError] = useState("");
  const [verifiedCustomerId, setVerifiedCustomerId] = useState<string | null>(
    null
  );
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => {
    setApiStatus("loading");
    setApiError("");
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function verifyCustomerAccess() {
      try {
        const response = await apiFetch("/api/protected/customer");
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            `Backend customer check returned status ${response.status}`
          );
        }

        const data = (await response.json()) as ProtectedCustomerResponse;
        if (!active) return;

        setVerifiedCustomerId(data.user?.id ?? session?.user?.id ?? null);
        setApiStatus("ready");
      } catch (err) {
        if (!active) return;
        setApiError(
          err instanceof Error
            ? err.message
            : "Unable to verify authenticated customer API access."
        );
        setApiStatus("error");
      }
    }

    verifyCustomerAccess();

    return () => {
      active = false;
    };
  }, [reloadKey, session?.user?.id]);

  return (
    <CustomerGuard>
      <DashboardShell
        title={`Welcome back${session?.user?.name ? `, ${session.user.name}` : ""}`}
        subtitle="Track your waste collection activity and account status."
      >
        {/* Backend Connection / Verification Banner */}
        {apiStatus === "loading" ? (
          <div className="mb-8 flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-4 text-sm text-zinc-600 shadow-xs">
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
              aria-hidden="true"
            />
            <span>Verifying authenticated backend session...</span>
          </div>
        ) : apiStatus === "error" ? (
          <div
            role="alert"
            className="mb-8 flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 sm:flex-row sm:items-center"
          >
            <div>
              <p className="text-sm font-semibold text-zinc-900">
                Backend API verification unavailable
              </p>
              <p className="mt-1 text-xs text-zinc-600">
                {apiError ||
                  "Could not reach /api/protected/customer with your JWT session."}
              </p>
            </div>
            <button
              type="button"
              onClick={retry}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Retry Connection
            </button>
          </div>
        ) : (
          <div className="mb-8 flex flex-col justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-3.5 text-sm sm:flex-row sm:items-center">
            <p className="font-medium text-emerald-900">
              Authenticated JWT session verified with Express backend.
            </p>
            {verifiedCustomerId ? (
              <span className="font-mono text-xs text-emerald-700">
                ID: {verifiedCustomerId}
              </span>
            ) : null}
          </div>
        )}

        {/* Overview Summary Cards */}
        <section aria-labelledby="summary-heading">
          <h2 id="summary-heading" className="sr-only">
            Dashboard summary statistics
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SUMMARY_CARDS.map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  {card.label}
                </p>
                {apiStatus === "loading" ? (
                  <div className="mt-3 h-8 w-20 animate-pulse rounded bg-emerald-50" />
                ) : (
                  <p className="mt-2 font-mono text-2xl font-bold text-zinc-900">
                    —
                  </p>
                )}
                <p className="mt-1 text-xs text-zinc-500">{card.helper}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Request Status Overview & Recent Collection Requests */}
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {/* Request Status Overview */}
          <section
            aria-labelledby="status-overview-heading"
            className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs"
          >
            <h2
              id="status-overview-heading"
              className="text-base font-semibold text-zinc-900"
            >
              Request Status Overview
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Breakdown of pickup requests by lifecycle stage.
            </p>

            <div className="mt-5 space-y-3">
              {STATUS_OVERVIEW_ITEMS.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-xl border border-zinc-100 bg-emerald-50/30 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-zinc-900">
                      {item.label}
                    </p>
                    <p className="text-xs text-zinc-500">{item.description}</p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-zinc-700">
                    —
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Collection Requests */}
          <section
            aria-labelledby="recent-requests-heading"
            className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs lg:col-span-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  id="recent-requests-heading"
                  className="text-base font-semibold text-zinc-900"
                >
                  Recent Collection Requests
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Your latest scheduled and completed waste pickups.
                </p>
              </div>
              <Link
                href="/waste-categories"
                className="inline-flex h-9 items-center rounded-full border border-emerald-200 bg-emerald-50 px-4 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
              >
                Browse Categories
              </Link>
            </div>

            {apiStatus === "loading" ? (
              <div className="mt-6 space-y-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-14 animate-pulse rounded-xl bg-emerald-50/50"
                  />
                ))}
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/25 p-8 text-center">
                <p className="text-sm font-semibold text-zinc-900">
                  No collection requests available yet
                </p>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-zinc-600">
                  Customer pickup statistics and collection request history
                  endpoints are not yet configured on the backend server. Once
                  enabled, your live requests and totals will appear here.
                </p>
                <Link
                  href="/dashboard/profile"
                  className="mt-5 inline-flex h-9 items-center justify-center rounded-full bg-emerald-600 px-5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  Manage Profile
                </Link>
              </div>
            )}
          </section>
        </div>
      </DashboardShell>
    </CustomerGuard>
  );
}
