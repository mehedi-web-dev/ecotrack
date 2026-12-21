import type { RecyclingSummary } from "@/lib/collections";

interface RecyclingSummaryCardsProps {
  summary: RecyclingSummary;
  compact?: boolean;
}

export function RecyclingSummaryCards({
  summary,
  compact = false,
}: RecyclingSummaryCardsProps) {
  const padding = compact ? "p-3" : "p-4";
  const valueSize = compact ? "text-base" : "text-xl";

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className={`rounded-xl border border-emerald-100 bg-emerald-50/40 ${padding}`}>
        <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          Total Collected
        </p>
        <p className={`mt-1 font-mono font-bold text-zinc-900 ${valueSize}`}>
          {summary.totalCollectedWeightKg.toFixed(2)} kg
        </p>
      </div>

      <div className={`rounded-xl border border-emerald-100 bg-emerald-50/60 ${padding}`}>
        <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-700">
          Recyclable
        </p>
        <p className={`mt-1 font-mono font-bold text-emerald-800 ${valueSize}`}>
          {summary.totalRecyclableWeightKg.toFixed(2)} kg
        </p>
      </div>

      <div className={`rounded-xl border border-zinc-200 bg-zinc-50/70 ${padding}`}>
        <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-600">
          Non-Recyclable
        </p>
        <p className={`mt-1 font-mono font-bold text-zinc-800 ${valueSize}`}>
          {summary.totalNonRecyclableWeightKg.toFixed(2)} kg
        </p>
      </div>

      <div className={`rounded-xl border border-teal-100 bg-teal-50/50 ${padding}`}>
        <p className="text-[11px] font-medium uppercase tracking-wider text-teal-700">
          Recyclable Rate
        </p>
        <p className={`mt-1 font-mono font-bold text-teal-800 ${valueSize}`}>
          {summary.recyclableRatePercent.toFixed(1)}%
        </p>
        <p className="mt-0.5 text-[11px] text-zinc-500">
          {summary.processedItemsCount}/{summary.totalItemsCount} items processed
        </p>
      </div>
    </div>
  );
}
