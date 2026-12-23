"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminShell } from "@/components/admin/admin-shell";
import { CategoryWeightChart } from "@/components/analytics/category-weight-chart";
import { MonthlyTrendsChart } from "@/components/analytics/monthly-trends-chart";
import { RecycledBreakdownChart } from "@/components/analytics/recycled-breakdown-chart";
import { RecyclingPerformanceCard } from "@/components/analytics/recycling-performance-card";
import { StatusDistributionChart } from "@/components/analytics/status-distribution-chart";
import { apiFetch } from "@/lib/auth";
import {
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

  const paidRequests = stats?.paymentStats?.paidRequests ?? stats?.paidRequests ?? 0;
  const unpaidRequests =
    stats?.paymentStats?.unpaidRequests ?? stats?.unpaidRequests ?? 0;
  const totalPaidRevenue =
    stats?.paymentStats?.totalPaidRevenue ?? stats?.totalPaidRevenue ?? 0;
  const totalPaymentTransactions =
    stats?.paymentStats?.totalPaymentTransactions ?? 0;
  const totalPaymentCount = paidRequests + unpaidRequests;
  const paidSharePct =
    totalPaymentCount > 0
      ? Math.round((paidRequests / totalPaymentCount) * 100)
      : 0;
  const categoryBreakdown = stats?.categoryBreakdown ?? [];
  const serviceAreaBreakdown = stats?.serviceAreaBreakdown ?? [];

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
            {/* 9 Required Summary Cards */}
            <section aria-labelledby="admin-kpi-heading">
              <h2 id="admin-kpi-heading" className="sr-only">
                Platform summary metrics
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Total Customers
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-zinc-900">
                    {stats.totalCustomers}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Registered customer accounts
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Total Operators
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-zinc-900">
                    {stats.totalOperators}
                  </p>
                  <Link
                    href="/admin/operators"
                    className="mt-1 inline-block text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    Manage operators &rarr;
                  </Link>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Total Collection Requests
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-zinc-900">
                    {stats.totalRequests}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {stats.approvedRequests} approved • {stats.assignedRequests}{" "}
                    assigned
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Pending Requests
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-amber-700">
                    {stats.pendingRequests}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Awaiting admin approval
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Scheduled Pickups
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-teal-700">
                    {stats.scheduledRequests}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Confirmed operator pickup dates
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Completed Requests
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-emerald-700">
                    {stats.completedRequests}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {stats.collectedRequests} collected awaiting settlement
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Total Waste Collected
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
                    Total Recycled Waste
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-emerald-700">
                    {stats.totalRecyclableWeightKg.toFixed(2)} kg
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {stats.overallRecyclableRate.toFixed(1)}% recyclable rate •{" "}
                    {stats.totalNonRecyclableWeightKg.toFixed(2)} kg non-recyclable
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Total Revenue
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-emerald-700">
                    ${totalPaidRevenue.toFixed(2)}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Confirmed paid revenue ({paidRequests} paid •{" "}
                    {totalPaymentTransactions} txns)
                  </p>
                </div>
              </div>
            </section>

            {/* Platform Resources & Payment Statistics */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Non-Recyclable Waste
                </p>
                <p className="mt-2 font-mono text-xl font-bold text-zinc-900">
                  {stats.totalNonRecyclableWeightKg.toFixed(2)} kg
                </p>
                <p className="mt-2 text-xs text-zinc-500">
                  Residual non-recyclable weight
                </p>
              </div>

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
                <Link
                  href="/admin/areas"
                  className="mt-2 inline-block text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Manage areas &rarr;
                </Link>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Payment Statistics
                </p>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="font-mono text-xl font-bold text-emerald-700">
                    {paidRequests} paid
                  </span>
                  <span className="font-mono text-sm font-semibold text-amber-700">
                    {unpaidRequests} unpaid
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-amber-100">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all"
                    style={{ width: `${paidSharePct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-zinc-500">
                  Billed fees (incl. unpaid): $
                  {stats.totalCollectedRevenue.toFixed(2)}
                </p>
              </div>
            </section>

            {/* Monthly Collection Requests & Monthly Paid Revenue Charts */}
            <div className="grid gap-6 lg:grid-cols-2">
              <MonthlyTrendsChart
                trends={stats.monthlyTrends}
                title="Monthly Collection Requests"
                subtitle="Total vs. collected/completed requests and collected weight (kg) by month."
              />

              <MonthlyTrendsChart
                trends={stats.monthlyTrends}
                metric="revenue"
                title="Monthly Revenue"
                subtitle="Confirmed paid revenue (USD) by month."
              />
            </div>

            {/* Recycled vs Non-Recycled Waste & Collection Status Distribution */}
            <div className="grid gap-6 lg:grid-cols-2">
              <RecycledBreakdownChart
                totalCollectedWeightKg={stats.totalCollectedWeightKg}
                totalRecyclableWeightKg={stats.totalRecyclableWeightKg}
                totalNonRecyclableWeightKg={stats.totalNonRecyclableWeightKg}
                overallRecyclableRate={stats.overallRecyclableRate}
              />

              <StatusDistributionChart
                statusBreakdown={stats.statusBreakdown}
                totalRequests={stats.totalRequests}
                title="Collection Request Status Distribution"
                subtitle="Request counts and share across all workflow stages."
              />
            </div>

            {/* Waste Category Distribution & Service-Area Statistics */}
            <div className="grid gap-6 lg:grid-cols-2">
              <CategoryWeightChart
                categories={categoryBreakdown}
                title="Waste Category Distribution"
                subtitle="Collected weight (kg) by waste category with recyclable vs. non-recyclable breakdown."
              />

              <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-zinc-900">
                      Service Area Collection Statistics
                    </h2>
                    <p className="mt-1 text-xs text-zinc-500">
                      Requests, collected weight, and confirmed paid revenue by
                      service area.
                    </p>
                  </div>
                  <Link
                    href="/admin/areas"
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    View areas &rarr;
                  </Link>
                </div>

                {serviceAreaBreakdown.length === 0 ? (
                  <div className="mt-6 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/25 p-8 text-center">
                    <p className="text-sm font-medium text-zinc-800">
                      No service area data yet
                    </p>
                    <p className="mt-1 text-xs text-zinc-600">
                      Area-level request counts and collected weights will
                      appear here once requests are submitted.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 overflow-x-auto rounded-xl border border-emerald-100">
                    <table className="w-full min-w-[460px] text-left text-xs">
                      <thead className="bg-emerald-50/60 font-semibold uppercase tracking-wider text-zinc-600">
                        <tr>
                          <th className="px-3.5 py-2.5">Service Area</th>
                          <th className="px-3.5 py-2.5">Requests</th>
                          <th className="px-3.5 py-2.5">Collected</th>
                          <th className="px-3.5 py-2.5 text-right">
                            Paid Revenue
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {serviceAreaBreakdown.map((area) => (
                          <tr
                            key={area.serviceArea}
                            className="hover:bg-emerald-50/20"
                          >
                            <td className="px-3.5 py-2.5 font-semibold text-zinc-900">
                              {area.serviceArea}
                            </td>
                            <td className="px-3.5 py-2.5 font-mono text-zinc-700">
                              {area.collectedRequests}/{area.totalRequests}
                            </td>
                            <td className="px-3.5 py-2.5 font-mono text-zinc-700">
                              {area.collectedWeightKg.toFixed(2)} kg
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-emerald-700">
                              ${area.paidRevenue.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>

            {/* Recycling Performance */}
            <RecyclingPerformanceCard performance={stats.recyclingPerformance} />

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
