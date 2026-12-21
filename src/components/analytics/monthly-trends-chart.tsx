export interface MonthlyTrendPoint {
  month: string;
  totalRequests: number;
  completedRequests: number;
  collectedWeightKg: number;
  paidRevenue?: number;
}

interface MonthlyTrendsChartProps {
  trends: MonthlyTrendPoint[];
  title?: string;
  subtitle?: string;
  showPaidRevenue?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function MonthlyTrendsChart({
  trends,
  title = "Monthly Collection Trends",
  subtitle = "Total vs. collected/completed requests by month.",
  showPaidRevenue = false,
  emptyTitle = "No monthly trend data yet",
  emptyDescription = "Monthly request volume and collection metrics will appear here as requests are processed.",
}: MonthlyTrendsChartProps) {
  const maxTrendRequests = trends.length
    ? Math.max(...trends.map((t) => t.totalRequests), 1)
    : 1;

  return (
    <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
          <p className="mt-1 text-xs text-zinc-500">{subtitle}</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-zinc-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-200" />
            Total Requests
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
            Collected/Completed
          </span>
        </div>
      </div>

      {trends.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/25 p-8 text-center">
          <p className="text-sm font-medium text-zinc-800">{emptyTitle}</p>
          <p className="mt-1 text-xs text-zinc-600">{emptyDescription}</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <div className="flex h-56 items-end gap-3 overflow-x-auto border-b border-zinc-100 pb-3 pt-4">
            {trends.map((trend) => {
              const totalPct = Math.round(
                (trend.totalRequests / maxTrendRequests) * 100
              );
              const completedPct = Math.round(
                (trend.completedRequests / maxTrendRequests) * 100
              );

              return (
                <div
                  key={trend.month}
                  className="flex min-w-[78px] flex-1 flex-col items-center gap-2"
                >
                  <div className="flex h-36 w-full items-end justify-center gap-1.5">
                    <div
                      title={`Total Requests: ${trend.totalRequests}`}
                      style={{
                        height: `${Math.max(
                          totalPct,
                          trend.totalRequests > 0 ? 8 : 2
                        )}%`,
                      }}
                      className="w-4 rounded-t-md bg-emerald-200 transition-all"
                    />
                    <div
                      title={`Collected/Completed: ${trend.completedRequests}`}
                      style={{
                        height: `${Math.max(
                          completedPct,
                          trend.completedRequests > 0 ? 8 : 2
                        )}%`,
                      }}
                      className="w-4 rounded-t-md bg-emerald-600 transition-all"
                    />
                  </div>
                  <div className="text-center">
                    <p className="font-mono text-[11px] font-semibold text-zinc-800">
                      {trend.month}
                    </p>
                    <p className="font-mono text-[10px] text-zinc-500">
                      {trend.collectedWeightKg.toFixed(1)} kg
                      {showPaidRevenue && trend.paidRevenue !== undefined
                        ? ` • $${trend.paidRevenue.toFixed(0)} paid`
                        : ""}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
