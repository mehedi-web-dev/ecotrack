"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CategoryWeightChart } from "@/components/analytics/category-weight-chart";
import { MonthlyTrendsChart } from "@/components/analytics/monthly-trends-chart";
import { OperatorGuard } from "@/components/operator/operator-guard";
import { OperatorShell } from "@/components/operator/operator-shell";
import { apiFetch } from "@/lib/auth";
import { useSession } from "@/lib/auth-client";
import {
  COLLECTION_STATUS_LIST,
  getStatusBadgeClasses,
  readApiError,
  type OperatorStats,
} from "@/lib/collections";

export default function OperatorDashboardPage() {
  const { data: session } = useSession();

  const [stats, setStats] = useState<OperatorStats | null>(null);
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
        const response = await apiFetch("/api/operator/collections/stats");
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `Failed to load operator statistics (status ${response.status})`
            )
          );
        }

        const data = (await response.json()) as { stats?: OperatorStats };
        if (!active) return;

        if (!data.stats) {
          throw new Error("Unexpected response from operator statistics.");
        }

        setStats(data.stats);
        setLoadState("ready");
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load operator statistics."
        );
        setLoadState("error");
      }
    }

    loadStats();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const summaryCards = stats
    ? [
        {
          label: "Assigned Requests",
          value: String(stats.totalRequests),
          helper: `${stats.pendingPickups} pending • ${stats.completedRequests} completed`,
        },
        {
          label: "Scheduled Requests",
          value: String(
            stats.scheduledRequests ?? stats.statusBreakdown.SCHEDULED ?? 0
          ),
          helper: "Confirmed pickup dates",
        },
        {
          label: "Collected Weight",
          value: `${(stats.totalCollectedWeightKg ?? 0).toFixed(2)} kg`,
          helper: `Estimated: ${stats.totalEstimatedWeightKg.toFixed(2)} kg`,
        },
        {
          label: "Recyclable Weight",
          value: `${(stats.totalRecyclableWeightKg ?? 0).toFixed(2)} kg`,
          helper: "Processed recyclable waste",
        },
        {
          label: "Non-Recyclable Weight",
          value: `${(stats.totalNonRecyclableWeightKg ?? 0).toFixed(2)} kg`,
          helper: "Residual non-recyclable waste",
        },
        {
          label: "Collected & Completed",
          value: `${stats.collectedRequests} / ${stats.completedRequests}`,
          helper: "Collected vs. completed pickups",
        },
      ]
    : [];

  return (
    <OperatorGuard>
      <OperatorShell
        title={`Operator Dashboard${session?.user?.name ? ` — ${session.user.name}` : ""}`}
        subtitle="Track assigned waste pickups, collection statistics, and status breakdown."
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
            <div className="h-48 animate-pulse rounded-2xl border border-emerald-100 bg-white" />
          </div>
        ) : loadState === "error" || !stats ? (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center"
          >
            <h2 className="text-base font-semibold text-zinc-900">
              Unable to load operator statistics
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
            <section aria-labelledby="operator-summary-heading">
              <h2 id="operator-summary-heading" className="sr-only">
                Operator summary metrics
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

            {/* Monthly Trends & Category Collected Weight */}
            <div className="grid gap-6 lg:grid-cols-2">
              <MonthlyTrendsChart
                trends={stats.monthlyTrends ?? []}
                subtitle="Your assigned vs. collected/completed requests and collected weight by month."
                emptyTitle="No monthly collection trends yet"
                emptyDescription="Monthly collection trends will appear once pickups are assigned and recorded."
              />

              <CategoryWeightChart
                categories={stats.categoryBreakdown ?? []}
                subtitle="Collected weight by waste category across your assigned pickups."
                emptyTitle="No category weight data yet"
                emptyDescription="Category-wise collected and recycled weights will appear after you record pickups."
              />
            </div>

            {/* Status Breakdown */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-zinc-900">
                    Request Status Breakdown
                  </h2>
                  <p className="mt-1 text-xs text-zinc-500">
                    Live distribution of assigned collection requests by status.
                  </p>
                </div>
                <Link
                  href="/operator/requests"
                  className="inline-flex h-9 items-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  View Assigned Requests
                </Link>
              </div>

              {stats.totalRequests === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/25 p-6 text-center">
                  <p className="text-sm font-medium text-zinc-800">
                    No collection requests assigned yet
                  </p>
                  <p className="mt-1 text-xs text-zinc-600">
                    When an administrator assigns pickup requests to you,
                    statistics and status counts will appear here.
                  </p>
                </div>
              ) : (
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {COLLECTION_STATUS_LIST.map((statusKey) => (
                    <div
                      key={statusKey}
                      className="flex items-center justify-between rounded-xl border border-zinc-100 bg-emerald-50/25 px-4 py-3"
                    >
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClasses(
                          statusKey
                        )}`}
                      >
                        {statusKey}
                      </span>
                      <span className="font-mono text-base font-bold text-zinc-900">
                        {stats.statusBreakdown[statusKey] ?? 0}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </OperatorShell>
    </OperatorGuard>
  );
}
