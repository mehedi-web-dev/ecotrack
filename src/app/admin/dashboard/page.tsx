"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminShell } from "@/components/admin/admin-shell";
import { apiFetch } from "@/lib/auth";
import {
  COLLECTION_STATUS_LIST,
  formatDate,
  getStatusBadgeClasses,
  readApiError,
  type AdminDashboardStats,
} from "@/lib/collections";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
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

    async function loadStats() {
      try {
        const response = await apiFetch("/api/admin/dashboard/stats");
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `Failed to load admin statistics (status ${response.status})`
            )
          );
        }

        const data = (await response.json()) as {
          stats?: AdminDashboardStats;
        };
        if (!active) return;

        if (!data.stats) {
          throw new Error("Unexpected response from admin dashboard stats.");
        }

        setStats(data.stats);
        setLoadState("ready");
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load admin dashboard statistics."
        );
        setLoadState("error");
      }
    }

    loadStats();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const maxTrendRequests = stats?.monthlyTrends.length
    ? Math.max(...stats.monthlyTrends.map((t) => t.totalRequests), 1)
    : 1;

  return (
    <AdminGuard>
      <AdminShell
        title="Admin Dashboard"
        subtitle="Monitor platform users, collection requests, weights, fees, and monthly trends."
      >
        {loadState === "loading" ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-28 animate-pulse rounded-2xl border border-emerald-100 bg-white"
                />
              ))}
            </div>
            <div className="h-64 animate-pulse rounded-2xl border border-emerald-100 bg-white" />
          </div>
        ) : loadState === "error" || !stats ? (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center"
          >
            <h2 className="text-base font-semibold text-zinc-900">
              Unable to load admin dashboard statistics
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
            {/* Primary KPI Grid */}
            <section aria-labelledby="admin-kpi-heading">
              <h2 id="admin-kpi-heading" className="sr-only">
                Platform summary metrics
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Customers &amp; Operators
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-zinc-900">
                    {stats.totalCustomers} / {stats.totalOperators}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {stats.totalCustomers} customers • {stats.totalOperators}{" "}
                    operators
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Total Requests
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-zinc-900">
                    {stats.totalRequests}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {stats.pendingRequests} pending • {stats.scheduledRequests}{" "}
                    scheduled • {stats.completedRequests} completed
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Est. / Collected Weight
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-zinc-900">
                    {stats.totalCollectedWeightKg.toFixed(2)} kg
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Estimated: {stats.totalEstimatedWeightKg.toFixed(2)} kg
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Collected Request Fees
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-emerald-700">
                    ${stats.totalCollectedRevenue.toFixed(2)}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Est. fees: ${stats.totalEstimatedRevenue.toFixed(2)} •{" "}
                    {stats.unpaidRequests} unpaid (not confirmed payments)
                  </p>
                </div>
              </div>
            </section>

            {/* Categories, Service Areas & Unpaid Requests */}
            <section className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Waste Categories
                </p>
                <p className="mt-2 font-mono text-xl font-bold text-zinc-900">
                  {stats.activeCategories}{" "}
                  <span className="text-sm font-normal text-zinc-500">
                    / {stats.totalCategories} total
                  </span>
                </p>
                <Link
                  href="/admin/categories"
                  className="mt-2 inline-block text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Manage categories &rarr;
                </Link>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Service Areas
                </p>
                <p className="mt-2 font-mono text-xl font-bold text-zinc-900">
                  {stats.activeServiceAreas}{" "}
                  <span className="text-sm font-normal text-zinc-500">
                    / {stats.totalServiceAreas} total
                  </span>
                </p>
                <p className="mt-2 text-xs text-zinc-500">
                  Active collection zones
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Unpaid Requests
                </p>
                <p className="mt-2 font-mono text-xl font-bold text-zinc-900">
                  {stats.unpaidRequests}
                </p>
                <Link
                  href="/admin/collections"
                  className="mt-2 inline-block text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Manage collections &rarr;
                </Link>
              </div>
            </section>

            {/* Status Breakdown & Monthly Trends Chart */}
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Status Breakdown */}
              <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
                <h2 className="text-base font-semibold text-zinc-900">
                  Status Breakdown
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Requests across all workflow stages.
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

              {/* Monthly Trends Chart */}
              <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-zinc-900">
                      Monthly Collection Trends
                    </h2>
                    <p className="mt-1 text-xs text-zinc-500">
                      Total vs. collected/completed requests and collected fees
                      by month.
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-zinc-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-emerald-200" />
                      Total
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                      Collected/Completed
                    </span>
                  </div>
                </div>

                {stats.monthlyTrends.length === 0 ? (
                  <div className="mt-6 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/25 p-8 text-center">
                    <p className="text-sm font-medium text-zinc-800">
                      No monthly trend data yet
                    </p>
                    <p className="mt-1 text-xs text-zinc-600">
                      Monthly request volume and collection metrics will appear
                      here as requests are created.
                    </p>
                  </div>
                ) : (
                  <div className="mt-6 space-y-4">
                    <div className="flex h-52 items-end gap-3 overflow-x-auto border-b border-zinc-100 pb-3 pt-4">
                      {stats.monthlyTrends.map((trend) => {
                        const totalPct = Math.round(
                          (trend.totalRequests / maxTrendRequests) * 100
                        );
                        const completedPct = Math.round(
                          (trend.completedRequests / maxTrendRequests) * 100
                        );

                        return (
                          <div
                            key={trend.month}
                            className="flex min-w-[64px] flex-1 flex-col items-center gap-2"
                          >
                            <div className="flex h-36 w-full items-end justify-center gap-1.5">
                              <div
                                title={`Total: ${trend.totalRequests}`}
                                style={{
                                  height: `${Math.max(totalPct, trend.totalRequests > 0 ? 8 : 2)}%`,
                                }}
                                className="w-4 rounded-t-md bg-emerald-200 transition-all"
                              />
                              <div
                                title={`Collected/Completed: ${trend.completedRequests}`}
                                style={{
                                  height: `${Math.max(completedPct, trend.completedRequests > 0 ? 8 : 2)}%`,
                                }}
                                className="w-4 rounded-t-md bg-emerald-600 transition-all"
                              />
                            </div>
                            <div className="text-center">
                              <p className="font-mono text-[11px] font-semibold text-zinc-800">
                                {trend.month}
                              </p>
                              <p className="font-mono text-[10px] text-zinc-500">
                                {trend.collectedWeightKg.toFixed(1)}kg • $
                                {trend.collectedRevenue.toFixed(0)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* Recent Requests */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-zinc-900">
                    Recent Collection Requests
                  </h2>
                  <p className="mt-1 text-xs text-zinc-500">
                    Latest customer requests across the platform.
                  </p>
                </div>
                <Link
                  href="/admin/collections"
                  className="inline-flex h-9 items-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  View All Collections
                </Link>
              </div>

              {stats.recentRequests.length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/25 p-8 text-center">
                  <p className="text-sm font-medium text-zinc-800">
                    No recent collection requests
                  </p>
                  <p className="mt-1 text-xs text-zinc-600">
                    Recent customer pickup requests will appear here once
                    submitted.
                  </p>
                </div>
              ) : (
                <div className="mt-5 overflow-x-auto rounded-xl border border-emerald-100">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="bg-emerald-50/60 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                      <tr>
                        <th className="px-4 py-3">Request #</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Operator</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {stats.recentRequests.map((req) => (
                        <tr
                          key={req._id}
                          className="transition-colors hover:bg-emerald-50/20"
                        >
                          <td className="px-4 py-3.5 font-mono text-xs font-semibold text-zinc-900">
                            {req.requestNumber}
                          </td>
                          <td className="px-4 py-3.5 text-zinc-800">
                            {req.customer?.name ||
                              req.customer?.email ||
                              "Customer"}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-zinc-600">
                            {req.assignedOperator?.name ||
                              req.assignedOperator?.email ||
                              "Unassigned"}
                          </td>
                          <td className="px-4 py-3.5 text-zinc-700">
                            {formatDate(req.createdAt)}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClasses(
                                req.status
                              )}`}
                            >
                              {req.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <Link
                              href={`/admin/collections/${req._id}`}
                              className="text-xs font-semibold text-emerald-700 hover:underline"
                            >
                              Manage &rarr;
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </AdminShell>
    </AdminGuard>
  );
}
