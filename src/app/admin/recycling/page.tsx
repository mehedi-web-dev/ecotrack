"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminShell } from "@/components/admin/admin-shell";
import { RecyclingSummaryCards } from "@/components/recycling/recycling-summary-cards";
import { apiFetch } from "@/lib/auth";
import {
  RECYCLING_STATUS_LIST,
  formatDate,
  getRecyclingBadgeClasses,
  readApiError,
  validateRecyclingWeightBreakdown,
  type CollectionRecord,
  type PaginationMeta,
  type RecyclingStatus,
} from "@/lib/collections";
import { useAdminOperators } from "@/lib/use-admin-operators";

const PAGE_LIMIT = 10;

export default function AdminRecyclingPage() {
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
  const [operatorFilter, setOperatorFilter] = useState("");
  const [page, setPage] = useState(1);

  const {
    operators,
    status: operatorsStatus,
    retry: retryOperators,
  } = useAdminOperators();

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [draftStatusByKey, setDraftStatusByKey] = useState<
    Record<string, RecyclingStatus>
  >({});
  const [draftNotesByKey, setDraftNotesByKey] = useState<
    Record<string, string>
  >({});
  const [draftRecyclableByKey, setDraftRecyclableByKey] = useState<
    Record<string, string>
  >({});
  const [draftNonRecyclableByKey, setDraftNonRecyclableByKey] = useState<
    Record<string, string>
  >({});
  const [itemErrorByKey, setItemErrorByKey] = useState<Record<string, string>>(
    {}
  );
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
      if (operatorFilter) params.set("operatorId", operatorFilter);

      try {
        const response = await apiFetch(
          `/api/admin/recycling?${params.toString()}`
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
  }, [searchQuery, statusFilter, operatorFilter, page, reloadKey]);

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
    setOperatorFilter("");
    setPage(1);
    setLoadState("loading");
  }

  async function handleUpdateItemStatus(
    requestId: string,
    categoryId: string,
    categoryName: string,
    currentStatus: RecyclingStatus,
    actualWeightKg: number,
    defaultRecyclable?: number,
    defaultNonRecyclable?: number
  ) {
    const key = `${requestId}:${categoryId}`;
    if (busyKey) return;

    const targetStatus = draftStatusByKey[key] ?? currentStatus;
    const note = (draftNotesByKey[key] ?? "").trim();
    const recRaw =
      draftRecyclableByKey[key] ?? String(defaultRecyclable ?? 0);
    const nonRecRaw =
      draftNonRecyclableByKey[key] ?? String(defaultNonRecyclable ?? 0);

    const isBothZeroOrEmpty =
      (recRaw.trim() === "" || Number(recRaw) === 0) &&
      (nonRecRaw.trim() === "" || Number(nonRecRaw) === 0);

    let weightFields:
      | { recyclableWeightKg: number; nonRecyclableWeightKg: number }
      | undefined;

    if (targetStatus === "PROCESSED" || !isBothZeroOrEmpty) {
      const validation = validateRecyclingWeightBreakdown(
        actualWeightKg,
        recRaw,
        nonRecRaw
      );
      if (!validation.valid) {
        setItemErrorByKey((prev) => ({
          ...prev,
          [key]: validation.error || "Invalid recycling weight breakdown.",
        }));
        return;
      }
      weightFields = {
        recyclableWeightKg: validation.recyclableWeightKg!,
        nonRecyclableWeightKg: validation.nonRecyclableWeightKg!,
      };
    }

    setItemErrorByKey((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

    setBusyKey(key);
    setBanner(null);

    try {
      const response = await apiFetch(`/api/admin/recycling/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [
            {
              categoryId,
              processingStatus: targetStatus,
              ...(weightFields ?? {}),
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
            `Unable to update "${categoryName}" recycling status.`
          ),
        });
        return;
      }

      setBanner({
        type: "success",
        message: `"${categoryName}" updated to ${targetStatus}.`,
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

  const hasActiveFilters = Boolean(
    searchQuery || statusFilter || operatorFilter
  );

  return (
    <AdminGuard>
      <AdminShell
        title="Recycling Management"
        subtitle="Audit collected waste items, inspect processing history, and correct item statuses."
      >
        {/* Filter & Search Toolbar */}
        <section className="mb-6 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs sm:p-5">
          <form
            onSubmit={handleSearchSubmit}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="sm:col-span-2">
              <label htmlFor="adm-rec-search" className="sr-only">
                Search by request number or customer name
              </label>
              <div className="flex gap-2">
                <input
                  id="adm-rec-search"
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
              <label htmlFor="adm-rec-status" className="sr-only">
                Filter by processing status
              </label>
              <select
                id="adm-rec-status"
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

            <div>
              <label htmlFor="adm-rec-operator" className="sr-only">
                Filter by operator
              </label>
              {operatorsStatus === "error" ? (
                <button
                  type="button"
                  onClick={retryOperators}
                  className="h-10 w-full rounded-xl border border-amber-200 bg-amber-50 px-3 text-xs font-medium text-amber-800 hover:bg-amber-100"
                >
                  Retry Operators
                </button>
              ) : (
                <select
                  id="adm-rec-operator"
                  value={operatorFilter}
                  disabled={operatorsStatus === "loading"}
                  onChange={(e) => {
                    setPage(1);
                    setLoadState("loading");
                    setOperatorFilter(e.target.value);
                  }}
                  className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-emerald-600 disabled:opacity-60"
                >
                  <option value="">
                    {operatorsStatus === "loading"
                      ? "Loading operators..."
                      : "All Operators"}
                  </option>
                  {operators.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.name ? `${op.name} (${op.email})` : op.email}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </form>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
            <span>
              {pagination.total}{" "}
              {pagination.total === 1
                ? "collected request"
                : "collected requests"}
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
                ? "No matching recycling records"
                : "No collected requests ready for recycling"}
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              {hasActiveFilters
                ? "Try adjusting your search or filter selections."
                : "Collected pickups will appear here for recycling oversight."}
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
              const operatorName =
                record.assignedOperator?.name ||
                record.assignedOperator?.email ||
                record.assignedOperatorId ||
                "Unassigned";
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
                        Customer:{" "}
                        <strong className="text-zinc-900">
                          {customerName}
                        </strong>{" "}
                        • Operator:{" "}
                        <strong className="text-zinc-900">
                          {operatorName}
                        </strong>{" "}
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
                    {record.recyclingSummary &&
                    typeof record.recyclingSummary === "object" ? (
                      <RecyclingSummaryCards
                        summary={record.recyclingSummary}
                        compact
                      />
                    ) : null}

                    {record.items.map((item) => {
                      const catId = String(item.categoryId);
                      const key = `${record._id}:${catId}`;
                      const currentStatus: RecyclingStatus =
                        item.processingStatus === "PROCESSED"
                          ? "PROCESSED"
                          : "PENDING";
                      const selectedStatus =
                        draftStatusByKey[key] ?? currentStatus;
                      const isBusy = busyKey === key;
                      const weight =
                        item.actualWeightKg ?? item.estimatedWeightKg;
                      const recInput =
                        draftRecyclableByKey[key] ??
                        String(item.recyclableWeightKg ?? 0);
                      const nonRecInput =
                        draftNonRecyclableByKey[key] ??
                        String(item.nonRecyclableWeightKg ?? 0);
                      const breakdown = validateRecyclingWeightBreakdown(
                        weight,
                        recInput,
                        nonRecInput
                      );
                      const itemError = itemErrorByKey[key];

                      return (
                        <div
                          key={catId}
                          className="space-y-3 rounded-xl border border-emerald-100 bg-emerald-50/20 p-4"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-zinc-900">
                                {item.categoryName}
                              </p>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getRecyclingBadgeClasses(
                                  currentStatus
                                )}`}
                              >
                                {currentStatus}
                              </span>
                            </div>
                            <p className="font-mono text-xs text-zinc-600">
                              Collected:{" "}
                              <strong className="text-zinc-900">
                                {weight.toFixed(2)} kg
                              </strong>{" "}
                              • Recyclable:{" "}
                              <strong className="text-emerald-700">
                                {(item.recyclableWeightKg ?? 0).toFixed(2)} kg
                              </strong>{" "}
                              • Non-Recyclable:{" "}
                              <strong className="text-zinc-900">
                                {(item.nonRecyclableWeightKg ?? 0).toFixed(2)}{" "}
                                kg
                              </strong>
                            </p>
                            {item.processedAt || item.processedBy ? (
                              <p className="text-[11px] text-zinc-500">
                                {item.processedAt
                                  ? `Processed: ${formatDate(item.processedAt)}`
                                  : ""}
                                {item.processedAt && item.processedBy
                                  ? " • "
                                  : ""}
                                {item.processedBy
                                  ? `Processor ID: ${item.processedBy}`
                                  : ""}
                              </p>
                            ) : null}
                            {item.processingNotes ? (
                              <p className="text-xs text-zinc-600">
                                Note: {item.processingNotes}
                              </p>
                            ) : null}
                          </div>

                          <div className="grid gap-2.5 border-t border-emerald-100/80 pt-3 sm:grid-cols-2 lg:grid-cols-5">
                            <div>
                              <label
                                htmlFor={`adm-status-${key}`}
                                className="mb-1 block text-[11px] font-medium text-zinc-600"
                              >
                                Processing Status
                              </label>
                              <select
                                id={`adm-status-${key}`}
                                value={selectedStatus}
                                onChange={(e) => {
                                  setDraftStatusByKey((prev) => ({
                                    ...prev,
                                    [key]: e.target.value as RecyclingStatus,
                                  }));
                                  setItemErrorByKey((prev) => {
                                    if (!prev[key]) return prev;
                                    const next = { ...prev };
                                    delete next[key];
                                    return next;
                                  });
                                }}
                                className="h-9 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium outline-none focus:border-emerald-600"
                              >
                                {RECYCLING_STATUS_LIST.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label
                                htmlFor={`adm-rec-${key}`}
                                className="mb-1 block text-[11px] font-medium text-zinc-600"
                              >
                                Recyclable (kg)
                              </label>
                              <input
                                id={`adm-rec-${key}`}
                                type="number"
                                min="0"
                                step="0.01"
                                value={recInput}
                                onChange={(e) => {
                                  setDraftRecyclableByKey((prev) => ({
                                    ...prev,
                                    [key]: e.target.value,
                                  }));
                                  setItemErrorByKey((prev) => {
                                    if (!prev[key]) return prev;
                                    const next = { ...prev };
                                    delete next[key];
                                    return next;
                                  });
                                }}
                                className="h-9 w-full rounded-xl border border-zinc-200 bg-white px-3 font-mono text-xs outline-none focus:border-emerald-600"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`adm-nonrec-${key}`}
                                className="mb-1 block text-[11px] font-medium text-zinc-600"
                              >
                                Non-Recyclable (kg)
                              </label>
                              <input
                                id={`adm-nonrec-${key}`}
                                type="number"
                                min="0"
                                step="0.01"
                                value={nonRecInput}
                                onChange={(e) => {
                                  setDraftNonRecyclableByKey((prev) => ({
                                    ...prev,
                                    [key]: e.target.value,
                                  }));
                                  setItemErrorByKey((prev) => {
                                    if (!prev[key]) return prev;
                                    const next = { ...prev };
                                    delete next[key];
                                    return next;
                                  });
                                }}
                                className="h-9 w-full rounded-xl border border-zinc-200 bg-white px-3 font-mono text-xs outline-none focus:border-emerald-600"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`adm-notes-${key}`}
                                className="mb-1 block text-[11px] font-medium text-zinc-600"
                              >
                                Processing Notes
                              </label>
                              <input
                                id={`adm-notes-${key}`}
                                type="text"
                                value={
                                  draftNotesByKey[key] ??
                                  item.processingNotes ??
                                  ""
                                }
                                onChange={(e) =>
                                  setDraftNotesByKey((prev) => ({
                                    ...prev,
                                    [key]: e.target.value,
                                  }))
                                }
                                placeholder="Optional notes"
                                className="h-9 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs outline-none focus:border-emerald-600"
                              />
                            </div>

                            <div className="flex items-end">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleUpdateItemStatus(
                                    record._id,
                                    catId,
                                    item.categoryName,
                                    currentStatus,
                                    weight,
                                    item.recyclableWeightKg,
                                    item.nonRecyclableWeightKg
                                  )
                                }
                                className="inline-flex h-9 w-full items-center justify-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                              >
                                {isBusy ? "Saving..." : "Update"}
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex flex-wrap items-center gap-3 font-mono">
                              <span className="text-zinc-600">
                                Entered Total:{" "}
                                <strong className="text-zinc-900">
                                  {breakdown.enteredTotal.toFixed(2)} kg
                                </strong>
                              </span>
                              <span
                                className={
                                  breakdown.valid
                                    ? "text-emerald-700"
                                    : "text-amber-700"
                                }
                              >
                                Remaining:{" "}
                                <strong>
                                  {breakdown.remainingKg.toFixed(2)} kg
                                </strong>
                              </span>
                            </div>
                            {itemError ? (
                              <span className="font-medium text-red-600">
                                {itemError}
                              </span>
                            ) : null}
                          </div>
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
      </AdminShell>
    </AdminGuard>
  );
}
