"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { OperatorGuard } from "@/components/operator/operator-guard";
import { OperatorShell } from "@/components/operator/operator-shell";
import { apiFetch } from "@/lib/auth";
import {
  RECYCLING_STATUS_LIST,
  formatDate,
  readApiError,
  type CollectionRecord,
  type PaginationMeta,
} from "@/lib/collections";

const PAGE_LIMIT = 10;

function getRecyclingBadgeClasses(status?: string): string {
  return status === "PROCESSED"
    ? "bg-emerald-100 text-emerald-800"
    : "bg-amber-100 text-amber-800";
}

export default function OperatorRecyclingPage() {
  const [records, setRecords] = useState<CollectionRecord[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [notesByKey, setNotesByKey] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const retry = useCallback(() => {
    setLoadState("loading");
    setErrorMessage("");
    setReloadKey((prev) => prev + 1);
  }, []);

  const refreshRecords = useCallback(() => {
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadRecycling() {
      const params = new URLSearchParams({
        sortBy: "collectedAt",
        sortOrder: "desc",
        page: String(page),
        limit: String(PAGE_LIMIT),
      });

      if (searchQuery) params.set("search", searchQuery);
      if (statusFilter) params.set("processingStatus", statusFilter);

      try {
        const response = await apiFetch(
          `/api/operator/recycling?${params.toString()}`
        );
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `Failed to load recycling records (status ${response.status})`
            )
          );
        }

        const data = (await response.json()) as {
          records?: CollectionRecord[];
          pagination?: PaginationMeta;
        };
        if (!active) return;

        setRecords(Array.isArray(data.records) ? data.records : []);
        if (data.pagination) {
          setPagination(data.pagination);
        }
        setLoadState("ready");
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load recycling records."
        );
        setLoadState("error");
      }
    }

    loadRecycling();

    return () => {
      active = false;
    };
  }, [searchQuery, statusFilter, page, reloadKey]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setLoadState("loading");
    setSearchQuery(searchInput.trim());
  }

  function handleClearFilters() {
    setSearchInput("");
    setSearchQuery("");
    setStatusFilter("");
    setPage(1);
    setLoadState("loading");
  }

  async function handleMarkProcessed(
    requestId: string,
    categoryId: string,
    categoryName: string
  ) {
    const key = `${requestId}:${categoryId}`;
    if (busyKey) return;

    setBusyKey(key);
    setBanner(null);

    const note = (notesByKey[key] ?? "").trim();

    try {
      const response = await apiFetch(`/api/operator/recycling/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [
            {
              categoryId,
              processingStatus: "PROCESSED",
              ...(note ? { processingNotes: note } : {}),
            },
          ],
        }),
      });

      if (!response.ok) {
        setBanner({
          type: "error",
          message: await readApiError(
            response,
            `Unable to mark "${categoryName}" as processed.`
          ),
        });
        return;
      }

      setBanner({
        type: "success",
        message: `"${categoryName}" marked as PROCESSED.`,
      });
      refreshRecords();
    } catch {
      setBanner({
        type: "error",
        message: "Network error while updating recycling status.",
      });
    } finally {
      setBusyKey(null);
    }
  }

  const hasActiveFilters = Boolean(searchQuery || statusFilter);

  return (
    <OperatorGuard>
      <OperatorShell
        title="Recycling Processing"
        subtitle="Mark collected waste items as processed and record optional processing notes."
      >
        {/* Filter & Search Toolbar */}
        <section className="mb-6 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs sm:p-5">
          <form
            onSubmit={handleSearchSubmit}
            className="grid gap-3 sm:grid-cols-3"
          >
            <div className="sm:col-span-2">
              <label htmlFor="rec-search" className="sr-only">
                Search by request number or customer name
              </label>
              <div className="flex gap-2">
                <input
                  id="rec-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by request # or customer name"
                  className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
                />
                <button
                  type="submit"
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Search
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="rec-status" className="sr-only">
                Filter by processing status
              </label>
              <select
                id="rec-status"
                value={statusFilter}
                onChange={(e) => {
                  setPage(1);
                  setLoadState("loading");
                  setStatusFilter(e.target.value);
                }}
                className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-emerald-600"
              >
                <option value="">All Processing Statuses</option>
                {RECYCLING_STATUS_LIST.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </form>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
            <span>
              {pagination.total}{" "}
              {pagination.total === 1 ? "collected request" : "collected requests"}
            </span>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="font-medium text-emerald-700 hover:underline"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        </section>

        {banner ? (
          <div
            role="alert"
            className={`mb-6 rounded-2xl border px-4 py-3 text-sm ${
              banner.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {banner.message}
          </div>
        ) : null}

        {loadState === "loading" ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-44 animate-pulse rounded-2xl border border-emerald-100 bg-white"
              />
            ))}
          </div>
        ) : loadState === "error" ? (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center"
          >
            <h2 className="text-base font-semibold text-zinc-900">
              Unable to load recycling records
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">{errorMessage}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 inline-flex h-10 items-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Retry
            </button>
          </div>
        ) : records.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-10 text-center">
            <h2 className="text-base font-semibold text-zinc-900">
              {hasActiveFilters
                ? "No matching collected requests"
                : "No collected requests ready for recycling"}
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              {hasActiveFilters
                ? "Try adjusting your search or processing status filter."
                : "Collected pickups assigned to you will appear here for recycling processing."}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-4 inline-flex h-10 items-center rounded-full border border-emerald-200 px-5 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
              >
                Reset Filters
              </button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-5">
            {records.map((record) => {
              const customerName =
                record.customer?.name ||
                record.customer?.email ||
                "Customer";
              const overallStatus = record.recyclingStatus || "PENDING";

              return (
                <article
                  key={record._id}
                  className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-sm font-bold text-zinc-900">
                          {record.requestNumber}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getRecyclingBadgeClasses(
                            overallStatus
                          )}`}
                        >
                          {overallStatus}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-zinc-600">
                        Customer: <strong className="text-zinc-900">{customerName}</strong>{" "}
                        • Collected:{" "}
                        {formatDate(record.collectedAt || record.createdAt)}
                      </p>
                    </div>

                    {record.finalWeightKg !== undefined ? (
                      <span className="rounded-xl bg-emerald-50 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-800">
                        Total: {record.finalWeightKg.toFixed(2)} kg
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-4 space-y-3">
                    {record.items.map((item) => {
                      const catId = String(item.categoryId);
                      const key = `${record._id}:${catId}`;
                      const itemStatus = item.processingStatus || "PENDING";
                      const isProcessed = itemStatus === "PROCESSED";
                      const isBusy = busyKey === key;
                      const weight =
                        item.actualWeightKg ?? item.estimatedWeightKg;

                      return (
                        <div
                          key={catId}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50/20 p-4 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-zinc-900">
                                {item.categoryName}
                              </p>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getRecyclingBadgeClasses(
                                  itemStatus
                                )}`}
                              >
                                {itemStatus}
                              </span>
                            </div>
                            <p className="font-mono text-xs text-zinc-600">
                              Actual Weight: {weight.toFixed(2)} kg
                            </p>
                            {item.processingNotes ? (
                              <p className="text-xs text-zinc-600">
                                Note: {item.processingNotes}
                              </p>
                            ) : null}
                            {isProcessed && item.processedAt ? (
                              <p className="text-[11px] text-emerald-700">
                                Processed on {formatDate(item.processedAt)}
                              </p>
                            ) : null}
                          </div>

                          {isProcessed ? (
                            <span className="inline-flex h-9 shrink-0 items-center rounded-full bg-emerald-100 px-4 text-xs font-semibold text-emerald-800">
                              Processed (Locked)
                            </span>
                          ) : (
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                              <input
                                type="text"
                                aria-label={`Processing notes for ${item.categoryName}`}
                                value={notesByKey[key] ?? ""}
                                onChange={(e) =>
                                  setNotesByKey((prev) => ({
                                    ...prev,
                                    [key]: e.target.value,
                                  }))
                                }
                                placeholder="Optional processing notes"
                                className="h-9 rounded-xl border border-zinc-200 bg-white px-3 text-xs outline-none focus:border-emerald-600 sm:w-52"
                              />
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleMarkProcessed(
                                    record._id,
                                    catId,
                                    item.categoryName
                                  )
                                }
                                className="inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                              >
                                {isBusy ? "Saving..." : "Mark Processed"}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}

            {pagination.totalPages > 1 ? (
              <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-white px-5 py-3 text-xs text-zinc-600">
                <span>
                  Page{" "}
                  <span className="font-semibold text-zinc-900">
                    {pagination.page}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-zinc-900">
                    {pagination.totalPages}
                  </span>
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => {
                      setLoadState("loading");
                      setPage((p) => Math.max(1, p - 1));
                    }}
                    className="inline-flex h-8 items-center rounded-full border border-zinc-200 px-3.5 font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => {
                      setLoadState("loading");
                      setPage((p) => Math.min(pagination.totalPages, p + 1));
                    }}
                    className="inline-flex h-8 items-center rounded-full border border-zinc-200 px-3.5 font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </OperatorShell>
    </OperatorGuard>
  );
}
