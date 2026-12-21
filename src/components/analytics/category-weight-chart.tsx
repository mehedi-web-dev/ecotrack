import type { CategoryBreakdownItem } from "@/lib/collections";

interface CategoryWeightChartProps {
  categories: CategoryBreakdownItem[];
  title?: string;
  subtitle?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function CategoryWeightChart({
  categories,
  title = "Waste Category Collected Weight",
  subtitle = "Collected weight by waste category with recyclable vs. non-recyclable breakdown.",
  emptyTitle = "No category collection data yet",
  emptyDescription = "Category-wise collected and recycled weights will appear after pickups are recorded.",
}: CategoryWeightChartProps) {
  const maxWeight = categories.length
    ? Math.max(...categories.map((c) => c.collectedWeightKg), 1)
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
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
            Recyclable
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-zinc-400" />
            Non-Recyclable
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-200" />
            Unprocessed
          </span>
        </div>
      </div>

      {categories.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/25 p-8 text-center">
          <p className="text-sm font-medium text-zinc-800">{emptyTitle}</p>
          <p className="mt-1 text-xs text-zinc-600">{emptyDescription}</p>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {categories.map((cat) => {
            const totalPct = (cat.collectedWeightKg / maxWeight) * 100;
            const recShare =
              cat.collectedWeightKg > 0
                ? (cat.recyclableWeightKg / cat.collectedWeightKg) * 100
                : 0;
            const nonRecShare =
              cat.collectedWeightKg > 0
                ? (cat.nonRecyclableWeightKg / cat.collectedWeightKg) * 100
                : 0;

            return (
              <div key={cat.categoryName} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-zinc-900">
                      {cat.categoryName}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      ({cat.itemsCount}{" "}
                      {cat.itemsCount === 1 ? "item" : "items"})
                    </span>
                  </div>
                  <div className="font-mono text-zinc-700">
                    <strong className="text-zinc-900">
                      {cat.collectedWeightKg.toFixed(2)} kg
                    </strong>{" "}
                    <span className="text-[11px] text-zinc-500">
                      ({cat.recyclableWeightKg.toFixed(2)} kg rec •{" "}
                      {cat.nonRecyclableWeightKg.toFixed(2)} kg non-rec)
                    </span>
                  </div>
                </div>

                <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className="flex h-full overflow-hidden rounded-full bg-emerald-200 transition-all"
                    style={{
                      width: `${Math.max(
                        Math.round(totalPct),
                        cat.collectedWeightKg > 0 ? 4 : 0
                      )}%`,
                    }}
                  >
                    {recShare > 0 ? (
                      <div
                        title={`Recyclable: ${cat.recyclableWeightKg.toFixed(2)} kg`}
                        className="h-full bg-emerald-600"
                        style={{ width: `${Math.min(recShare, 100)}%` }}
                      />
                    ) : null}
                    {nonRecShare > 0 ? (
                      <div
                        title={`Non-Recyclable: ${cat.nonRecyclableWeightKg.toFixed(2)} kg`}
                        className="h-full bg-zinc-400"
                        style={{
                          width: `${Math.min(
                            nonRecShare,
                            Math.max(0, 100 - recShare)
                          )}%`,
                        }}
                      />
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
