export default function Loading() {
  return (
    <div className="flex min-h-screen flex-1 items-center justify-center bg-emerald-50/30 px-4 font-sans text-zinc-900">
      <div className="flex flex-col items-center gap-3 text-center">
        <div
          className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-zinc-600">Loading EcoTrack...</p>
      </div>
    </div>
  );
}
