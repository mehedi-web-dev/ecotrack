"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CustomerGuard } from "@/components/dashboard/customer-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { apiFetch } from "@/lib/auth";
import { useSession } from "@/lib/auth-client";
import {
  COLLECTION_STATUS_LIST,
  formatDate,
  getStatusBadgeClasses,
  readApiError,
  type CollectionRecord,
  type CustomerStats,
} from "@/lib/collections";

export default function CustomerDashboardPage() {
  const { data: session } = useSession();

  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [recentRequests, setRecentRequests] = useState<CollectionRecord[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => {
    setLoadState("loading");
    setErrorMessage("");
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [statsRes, recentRes] = await Promise.all([
          apiFetch("/api/collections/my/stats"),
          apiFetch(
            "/api/collections/my?limit=5&sortBy=createdAt&sortOrder=desc"
          ),
        ]);

        if (!active) return;

        if (!statsRes.ok) {
          throw new Error(
            await readApiError(
              statsRes,
              `Failed to load collection statistics (status ${statsRes.status})`
            )
          );
        }

        if (!recentRes.ok) {
          throw new Error(
            await readApiError(
              recentRes,
              `Failed to load recent requests (status ${recentRes.status})`
            )
          );
        }

        const statsData = (await statsRes.json()) as { stats?: CustomerStats };
        const recentData = (await recentRes.json()) as {
          collections?: CollectionRecord[];
        };

        if (!active) return;

        if (!statsData.stats) {
          throw new Error("Unexpected response from customer statistics.");
        }

        setStats(statsData.stats);
        setRecentRequests(
          Array.isArray(recentData.collections) ? recentData.collections : []
        );
        setLoadState("ready");
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load your dashboard data."
        );
        setLoadState("error");
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const summaryCards = stats
    ? [
        {
          label: "Total Requests",
          value: String(stats.totalRequests),
          helper: "All pickup requests",
        },
        {
          label: "Active Requests",
          value: String(stats.activeRequests),
          helper: "Requested through collected",
        },
        {
          label: "Completed Collections",
          value: String(stats.completedRequests),
          helper: "Verified & completed",
        },
        {
          label: "Unpaid Requests",
          value: String(stats.unpaidRequests),
          helper: "Awaiting settlement",
        },
        {
          label: "Total Est. Weight",
          value: `${stats.totalEstimatedWeightKg.toFixed(2)} kg`,
          helper: "Non-cancelled requests",
        },
        {
          label: "Total Est. Fee",
          value: `$${stats.totalEstimatedFee.toFixed(2)}`,
          helper: "Estimated collection value",
        },
      ]
    : [];

  return (
    <CustomerGuard>
      <DashboardShell
        title={`Welcome back${session?.user?.name ? `, ${session.user.name}` : ""}`}
        subtitle="Track your waste collection requests, status breakdown, and recycling activity."
      >
        {loadState === "loading" ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-28 animate-pulse rounded-2xl border border-emerald-100 bg-white"
                />
              ))}
            </div>
            <div className="h-56 animate-pulse rounded-2xl border border-emerald-100 bg-white" />
          </div>
        ) : loadState === "error" || !stats ? (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center"
          >
            <h2 className="text-base font-semibold text-zinc-900">
              Unable to load dashboard statistics
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">{errorMessage}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Summary Cards */}
            <section aria-labelledby="summary-heading">
              <h2 id="summary-heading" className="sr-only">
                Dashboard summary statistics
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {summaryCards.map((card) => (
                  <div
                    key={card.label}
                    className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      {card.label}
                    </p>
                    <p className="mt-2 font-mono text-2xl font-bold text-zinc-900">
                      {card.value}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">{card.helper}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Status Breakdown & Recent Collection Requests */}
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Status Breakdown */}
              <section
                aria-labelledby="status-overview-heading"
                className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs"
              >
                <h2
                  id="status-overview-heading"
                  className="text-base font-semibold text-zinc-900"
                >
                  Request Status Breakdown
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Live counts across your collection requests.
                </p>

                <div className="mt-5 space-y-2.5">
                  {COLLECTION_STATUS_LIST.map((statusKey) => (
                    <div
                      key={statusKey}
                      className="flex items-center justify-between rounded-xl border border-zinc-100 bg-emerald-50/25 px-3.5 py-2.5"
                    >
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeClasses(
                          statusKey
                        )}`}
                      >
                        {statusKey}
                      </span>
                      <span className="font-mono text-sm font-bold text-zinc-900">
                        {stats.statusBreakdown[statusKey] ?? 0}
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
                  <div className="flex items-center gap-2">
                    <Link
                      href="/dashboard/requests"
                      className="inline-flex h-9 items-center rounded-full border border-emerald-200 bg-emerald-50 px-4 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
                    >
                      View All
                    </Link>
                    <Link
                      href="/dashboard/request-pickup"
                      className="inline-flex h-9 items-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                    >
                      + Request Pickup
                    </Link>
                  </div>
                </div>

                {recentRequests.length === 0 ? (
                  <div className="mt-6 rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/25 p-8 text-center">
                    <p className="text-sm font-semibold text-zinc-900">
                      No collection requests yet
                    </p>
                    <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-zinc-600">
                      Schedule your first waste pickup to start tracking
                      collections and recycling impact.
                    </p>
                    <Link
                      href="/dashboard/request-pickup"
                      className="mt-5 inline-flex h-9 items-center justify-center rounded-full bg-emerald-600 px-5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                    >
                      Request Pickup
                    </Link>
                  </div>
                ) : (
                  <div className="mt-5 divide-y divide-zinc-100 rounded-xl border border-emerald-100">
                    {recentRequests.map((req) => (
                      <div
                        key={req._id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm"
                      >
                        <div>
                          <p className="font-mono text-xs font-semibold text-zinc-900">
                            {req.requestNumber}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-500">
                            Pickup:{" "}
                            {formatDate(req.scheduledDate || req.preferredDate)}{" "}
                            • {req.totalEstimatedWeightKg.toFixed(2)} kg • $
                            {req.estimatedFee.toFixed(2)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClasses(
                              req.status
                            )}`}
                          >
                            {req.status}
                          </span>
                          <Link
                            href={`/dashboard/requests/${req._id}`}
                            className="text-xs font-semibold text-emerald-700 hover:underline"
                          >
                            Details &rarr;
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </DashboardShell>
    </CustomerGuard>
  );
}
