import Link from "next/link";
import type { AdminRecyclingPerformance } from "@/lib/collections";

interface RecyclingPerformanceCardProps {
  performance?: AdminRecyclingPerformance;
}

export function RecyclingPerformanceCard({
  performance,
}: RecyclingPerformanceCardProps) {
  const hasData = Boolean(
    performance && performance.totalEligibleRequests > 0
  );

  return (
    <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-zinc-900">
            Recycling Performance
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Processing completion across eligible collected requests, items, and
            recycled weights.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {hasData && performance ? (
            <span className="rounded-full bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold text-emerald-800">
              Completion: {performance.completionRatePercent.toFixed(1)}%
            </span>
          ) : null}
          <Link
            href="/admin/recycling"
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Manage recycling &rarr;
          </Link>
        </div>
      </div>

      {!hasData || !performance ? (
        <div className="mt-6 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/25 p-8 text-center">
          <p className="text-sm font-medium text-zinc-800">
            No recycling performance data yet
          </p>
          <p className="mt-1 text-xs text-zinc-600">
            Processing completion rates and item-level recycling metrics will
            appear once pickups reach COLLECTED or COMPLETED status.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {/* Rate Progress Bars */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 rounded-xl border border-emerald-100 bg-emerald-50/30 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-800">
                  Processing Completion Rate
                </span>
                <span className="font-mono font-bold text-emerald-700">
                  {performance.completionRatePercent.toFixed(1)}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-emerald-100">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(0, performance.completionRatePercent)
                    )}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-zinc-500">
                {performance.processedRequests} of{" "}
                {performance.totalEligibleRequests} eligible requests fully
                processed
              </p>
            </div>

            <div className="space-y-1.5 rounded-xl border border-teal-100 bg-teal-50/30 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-800">
                  Recyclable Rate
                </span>
                <span className="font-mono font-bold text-teal-700">
                  {performance.recyclableRatePercent.toFixed(1)}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-teal-100">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(0, performance.recyclableRatePercent)
                    )}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-zinc-500">
                {performance.totalRecyclableWeightKg.toFixed(2)} kg recyclable
                of {performance.totalCollectedWeightKg.toFixed(2)} kg collected
              </p>
            </div>
          </div>

          {/* Requests, Items & Weights Summary */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-zinc-100 bg-zinc-50/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Eligible Requests
              </p>
              <dl className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-zinc-600">Total Eligible</dt>
                  <dd className="font-mono font-semibold text-zinc-900">
                    {performance.totalEligibleRequests}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-600">Processed</dt>
                  <dd className="font-mono font-semibold text-emerald-700">
                    {performance.processedRequests}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-600">Pending</dt>
                  <dd className="font-mono font-semibold text-amber-700">
                    {performance.pendingRequests}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-zinc-100 bg-zinc-50/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Waste Items
              </p>
              <dl className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-zinc-600">Total Items</dt>
                  <dd className="font-mono font-semibold text-zinc-900">
                    {performance.totalItems}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-600">Processed</dt>
                  <dd className="font-mono font-semibold text-emerald-700">
                    {performance.processedItems}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-600">Pending</dt>
                  <dd className="font-mono font-semibold text-amber-700">
                    {performance.pendingItems}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-zinc-100 bg-zinc-50/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Weight Breakdown
              </p>
              <dl className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-zinc-600">Collected</dt>
                  <dd className="font-mono font-semibold text-zinc-900">
                    {performance.totalCollectedWeightKg.toFixed(2)} kg
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-600">Recyclable</dt>
                  <dd className="font-mono font-semibold text-emerald-700">
                    {performance.totalRecyclableWeightKg.toFixed(2)} kg
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-600">Non-Recyclable</dt>
                  <dd className="font-mono font-semibold text-zinc-800">
                    {performance.totalNonRecyclableWeightKg.toFixed(2)} kg
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
