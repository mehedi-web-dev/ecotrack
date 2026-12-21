import {
  COLLECTION_STATUS_LIST,
  getStatusBadgeClasses,
  type CollectionStatus,
} from "@/lib/collections";

interface StatusDistributionChartProps {
  statusBreakdown: Record<CollectionStatus, number>;
  totalRequests: number;
  title?: string;
  subtitle?: string;
}

function getStatusBarColor(status: CollectionStatus): string {
  switch (status) {
    case "COMPLETED":
      return "bg-emerald-600";
    case "COLLECTED":
      return "bg-teal-600";
    case "ASSIGNED":
      return "bg-teal-500";
    case "SCHEDULED":
      return "bg-cyan-500";
    case "APPROVED":
      return "bg-sky-500";
    case "CANCELLED":
      return "bg-red-500";
    case "REQUESTED":
    default:
      return "bg-amber-500";
  }
}

export function StatusDistributionChart({
  statusBreakdown,
  totalRequests,
  title = "Collection Status Distribution",
  subtitle = "Request counts and share across all workflow stages.",
}: StatusDistributionChartProps) {
  return (
    <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
      <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
      <p className="mt-1 text-xs text-zinc-500">{subtitle}</p>

      {totalRequests === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/25 p-6 text-center">
          <p className="text-sm font-medium text-zinc-800">
            No collection requests yet
          </p>
          <p className="mt-1 text-xs text-zinc-600">
            Status distribution will appear once collection requests are recorded.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {COLLECTION_STATUS_LIST.map((statusKey) => {
            const count = statusBreakdown[statusKey] ?? 0;
            const pct =
              totalRequests > 0 ? Math.round((count / totalRequests) * 100) : 0;

            return (
              <div key={statusKey} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeClasses(
                      statusKey
                    )}`}
                  >
                    {statusKey}
                  </span>
                  <span className="font-mono font-semibold text-zinc-800">
                    {count}{" "}
                    <span className="font-normal text-zinc-500">({pct}%)</span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className={`h-full rounded-full transition-all ${getStatusBarColor(
                      statusKey
                    )}`}
                    style={{ width: `${Math.max(pct, count > 0 ? 3 : 0)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
