interface RecycledBreakdownChartProps {
  totalCollectedWeightKg: number;
  totalRecyclableWeightKg: number;
  totalNonRecyclableWeightKg: number;
  overallRecyclableRate: number;
}

export function RecycledBreakdownChart({
  totalCollectedWeightKg,
  totalRecyclableWeightKg,
  totalNonRecyclableWeightKg,
  overallRecyclableRate,
}: RecycledBreakdownChartProps) {
  const unprocessedKg = Math.max(
    0,
    Number(
      (
        totalCollectedWeightKg -
        totalRecyclableWeightKg -
        totalNonRecyclableWeightKg
      ).toFixed(2)
    )
  );

  const recyclablePct =
    totalCollectedWeightKg > 0
      ? Number(
          ((totalRecyclableWeightKg / totalCollectedWeightKg) * 100).toFixed(1)
        )
      : 0;
  const nonRecyclablePct =
    totalCollectedWeightKg > 0
      ? Number(
          ((totalNonRecyclableWeightKg / totalCollectedWeightKg) * 100).toFixed(
            1
          )
        )
      : 0;
  const unprocessedPct =
    totalCollectedWeightKg > 0
      ? Math.max(0, Number((100 - recyclablePct - nonRecyclablePct).toFixed(1)))
      : 0;

  return (
    <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-zinc-900">
            Recycled vs. Non-Recycled Waste
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Comparison of processed recyclable, non-recyclable, and pending
            collected weight.
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold text-emerald-800">
          Recyclable Rate: {overallRecyclableRate.toFixed(1)}%
        </span>
      </div>

      {totalCollectedWeightKg === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/25 p-8 text-center">
          <p className="text-sm font-medium text-zinc-800">
            No collected waste weight recorded yet
          </p>
          <p className="mt-1 text-xs text-zinc-600">
            Recycled and non-recyclable waste shares will appear here once
            collections are weighed and processed.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {/* Stacked Share Bar */}
          <div>
            <div className="h-4 w-full overflow-hidden rounded-full bg-zinc-100">
              <div className="flex h-full w-full">
                {recyclablePct > 0 ? (
                  <div
                    title={`Recyclable: ${totalRecyclableWeightKg.toFixed(2)} kg (${recyclablePct}%)`}
                    className="h-full bg-emerald-600 transition-all"
                    style={{ width: `${recyclablePct}%` }}
                  />
                ) : null}
                {nonRecyclablePct > 0 ? (
                  <div
                    title={`Non-Recyclable: ${totalNonRecyclableWeightKg.toFixed(2)} kg (${nonRecyclablePct}%)`}
                    className="h-full bg-zinc-500 transition-all"
                    style={{ width: `${nonRecyclablePct}%` }}
                  />
                ) : null}
                {unprocessedPct > 0 ? (
                  <div
                    title={`Pending Processing: ${unprocessedKg.toFixed(2)} kg (${unprocessedPct}%)`}
                    className="h-full bg-amber-300 transition-all"
                    style={{ width: `${unprocessedPct}%` }}
                  />
                ) : null}
              </div>
            </div>
          </div>

          {/* Individual Breakdown Bars */}
          <div className="space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-zinc-800">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                  Recycled (Recyclable)
                </span>
                <span className="font-mono font-semibold text-emerald-700">
                  {totalRecyclableWeightKg.toFixed(2)} kg ({recyclablePct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full rounded-full bg-emerald-600"
                  style={{
                    width: `${Math.max(
                      recyclablePct,
                      totalRecyclableWeightKg > 0 ? 3 : 0
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-zinc-800">
                  <span className="h-2.5 w-2.5 rounded-xs bg-zinc-500" />
                  Non-Recycled (Non-Recyclable)
                </span>
                <span className="font-mono font-semibold text-zinc-800">
                  {totalNonRecyclableWeightKg.toFixed(2)} kg ({nonRecyclablePct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full rounded-full bg-zinc-500"
                  style={{
                    width: `${Math.max(
                      nonRecyclablePct,
                      totalNonRecyclableWeightKg > 0 ? 3 : 0
                    )}%`,
                  }}
                />
              </div>
            </div>

            {unprocessedKg > 0 ? (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 font-medium text-zinc-800">
                    <span className="h-2.5 w-2.5 rounded-xs bg-amber-300" />
                    Pending Recycling Processing
                  </span>
                  <span className="font-mono font-semibold text-amber-800">
                    {unprocessedKg.toFixed(2)} kg ({unprocessedPct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className="h-full rounded-full bg-amber-300"
                    style={{ width: `${Math.max(unprocessedPct, 3)}%` }}
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
