"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { StatusDistributionChart } from "@/components/analytics/status-distribution-chart";
import { CustomerGuard } from "@/components/dashboard/customer-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { apiFetch } from "@/lib/auth";
import { useSession } from "@/lib/auth-client";
import {
  formatDate,
  getStatusBadgeClasses,
  readApiError,
  type CustomerStats,
} from "@/lib/collections";

export default function CustomerDashboardPage() {
  const { data: session } = useSession();

  const [stats, setStats] = useState<CustomerStats | null>(null);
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
        const statsRes = await apiFetch("/api/collections/my/stats");
        if (!active) return;

        if (!statsRes.ok) {
          throw new Error(
            await readApiError(
              statsRes,
              `Failed to load collection statistics (status ${statsRes.status})`
            )
          );
        }

        const statsData = (await statsRes.json()) as { stats?: CustomerStats };
        if (!active) return;

        if (!statsData.stats) {
          throw new Error("Unexpected response from customer statistics.");
        }

        setStats(statsData.stats);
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

  const completedCount = stats
    ? stats.completedCollections ?? stats.completedRequests
    : 0;
  const recentRequests = stats?.recentRequests ?? [];

  const summaryCards = stats
    ? [
        {
          label: "Total Requests",
          value: String(stats.totalRequests),
          helper: `${stats.activeRequests} active • ${stats.cancelledRequests} cancelled`,
        },
        {
          label: "Pending Requests",
          value: String(stats.pendingRequests),
          helper: "Awaiting admin approval",
        },
        {
          label: "Scheduled Pickups",
          value: String(stats.scheduledPickups),
          helper: "Confirmed pickup dates",
        },
        {
          label: "Completed Collections",
          value: String(completedCount),
          helper: "Verified & completed",
        },
        {
          label: "Total Waste Collected",
          value: `${stats.totalCollectedWeightKg.toFixed(2)} kg`,
          helper: `Estimated: ${stats.totalEstimatedWeightKg.toFixed(2)} kg`,
        },
        {
          label: "Total Amount Paid",
          value: `$${stats.totalAmountPaid.toFixed(2)}`,
          helper: `${stats.unpaidRequests} unpaid • Est. fees: $${stats.totalEstimatedFee.toFixed(2)}`,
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
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="h-64 animate-pulse rounded-2xl border border-emerald-100 bg-white" />
              <div className="h-64 animate-pulse rounded-2xl border border-emerald-100 bg-white lg:col-span-2" />
            </div>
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
            {/* Six Summary Cards */}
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

            {/* Request Status Overview & Recent Collection Requests */}
            <div className="grid gap-6 lg:grid-cols-3">
              <StatusDistributionChart
                statusBreakdown={stats.statusBreakdown}
                totalRequests={stats.totalRequests}
                title="Request Status Overview"
                subtitle="Live counts and share across your collection requests."
              />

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
                      Your latest waste collection requests and pickup progress.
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
                    {recentRequests.map((req) => {
                      const hasCollectedWeight =
                        req.finalWeightKg !== undefined &&
                        req.finalWeightKg !== null &&
                        (req.status === "COLLECTED" ||
                          req.status === "COMPLETED");

                      return (
                        <div
                          key={req._id}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm transition-colors hover:bg-emerald-50/20"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="font-mono text-xs font-semibold text-zinc-900">
                              {req.requestNumber}
                            </p>
                            <p className="text-xs text-zinc-500">
                              Requested: {formatDate(req.createdAt)} • Est. Fee:{" "}
                              <span className="font-mono font-medium text-zinc-700">
                                ${req.estimatedFee.toFixed(2)}
                              </span>
                              {hasCollectedWeight ? (
                                <>
                                  {" "}
                                  • Collected:{" "}
                                  <span className="font-mono font-medium text-emerald-700">
                                    {req.finalWeightKg!.toFixed(2)} kg
                                  </span>
                                </>
                              ) : (
                                <>
                                  {" "}
                                  • Est. Weight:{" "}
                                  <span className="font-mono font-medium text-zinc-700">
                                    {req.totalEstimatedWeightKg.toFixed(2)} kg
                                  </span>
                                </>
                              )}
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
                              View Details &rarr;
                            </Link>
                          </div>
                        </div>
                      );
                    })}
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
