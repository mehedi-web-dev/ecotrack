"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { OperatorGuard } from "@/components/operator/operator-guard";
import { OperatorShell } from "@/components/operator/operator-shell";
import { apiFetch } from "@/lib/auth";
import {
  COLLECTION_STATUS_LIST,
  formatDate,
  getStatusBadgeClasses,
  readApiError,
  type CollectionRecord,
  type PaginationMeta,
} from "@/lib/collections";

const PAGE_LIMIT = 10;

export default function OperatorAssignedRequestsPage() {
  const [collections, setCollections] = useState<CollectionRecord[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState(1);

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

    async function loadAssignedRequests() {
      const params = new URLSearchParams({
        sortBy,
        sortOrder,
        page: String(page),
        limit: String(PAGE_LIMIT),
      });

      if (searchQuery) params.set("search", searchQuery);
      if (statusFilter) params.set("status", statusFilter);

      try {
        const response = await apiFetch(
          `/api/operator/collections?${params.toString()}`
        );
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `Failed to load assigned requests (status ${response.status})`
            )
          );
        }

        const data = (await response.json()) as {
          collections?: CollectionRecord[];
          pagination?: PaginationMeta;
        };
        if (!active) return;

        setCollections(
          Array.isArray(data.collections) ? data.collections : []
        );
        if (data.pagination) {
          setPagination(data.pagination);
        }
        setLoadState("ready");
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load assigned collection requests."
        );
        setLoadState("error");
      }
    }

    loadAssignedRequests();

    return () => {
      active = false;
    };
  }, [searchQuery, statusFilter, sortBy, sortOrder, page, reloadKey]);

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
    setSortBy("createdAt");
    setSortOrder("desc");
    setPage(1);
    setLoadState("loading");
  }

  const hasActiveFilters = Boolean(
    searchQuery ||
      statusFilter ||
      sortBy !== "createdAt" ||
      sortOrder !== "desc"
  );

  return (
    <OperatorGuard>
      <OperatorShell
        title="Assigned Requests"
        subtitle="Review pickup requests assigned to your route, schedule pickups, and record collections."
      >
        {/* Search, Filter & Sort Toolbar */}
        <section className="mb-6 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs sm:p-5">
          <form
            onSubmit={handleSearchSubmit}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
          >
            <div className="sm:col-span-2">
              <label htmlFor="op-search" className="sr-only">
                Search by request number or customer name
              </label>
              <div className="flex gap-2">
                <input
                  id="op-search"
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
              <label htmlFor="op-status" className="sr-only">
                Filter by status
              </label>
              <select
                id="op-status"
                value={statusFilter}
                onChange={(e) => {
                  setPage(1);
                  setLoadState("loading");
                  setStatusFilter(e.target.value);
                }}
                className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-emerald-600"
              >
                <option value="">All Statuses</option>
                {COLLECTION_STATUS_LIST.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="op-sort-by" className="sr-only">
                Sort field
              </label>
              <select
                id="op-sort-by"
                value={sortBy}
                onChange={(e) => {
                  setPage(1);
                  setLoadState("loading");
                  setSortBy(e.target.value);
                }}
                className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-emerald-600"
              >
                <option value="createdAt">Sort: Created Date</option>
                <option value="preferredDate">Sort: Pickup Date</option>
                <option value="totalEstimatedWeightKg">Sort: Est. Weight</option>
                <option value="status">Sort: Status</option>
              </select>
            </div>

            <div>
              <label htmlFor="op-sort-order" className="sr-only">
                Sort order
              </label>
              <select
                id="op-sort-order"
                value={sortOrder}
                onChange={(e) => {
                  setPage(1);
                  setLoadState("loading");
                  setSortOrder(e.target.value === "asc" ? "asc" : "desc");
                }}
                className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-emerald-600"
              >
                <option value="desc">Descending</option>
                <option value="asc">Ascending</option>
              </select>
            </div>
          </form>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
            <span>
              {pagination.total}{" "}
              {pagination.total === 1 ? "request" : "requests"} found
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

        {/* Table Content */}
        {loadState === "loading" ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-20 animate-pulse rounded-2xl border border-emerald-100 bg-white"
              />
            ))}
          </div>
        ) : loadState === "error" ? (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center"
          >
            <h2 className="text-base font-semibold text-zinc-900">
              Unable to load assigned requests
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
        ) : collections.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-10 text-center">
            <h2 className="text-base font-semibold text-zinc-900">
              {hasActiveFilters
                ? "No matching assigned requests"
                : "No assigned collection requests yet"}
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              {hasActiveFilters
                ? "Try adjusting your search or filter selections."
                : "Assigned pickup requests will appear here once dispatched to you."}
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
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-emerald-100 bg-white shadow-xs">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-emerald-100 bg-emerald-50/50 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                  <tr>
                    <th className="px-5 py-3.5">Request #</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Pickup Date</th>
                    <th className="px-5 py-3.5">Location</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {collections.map((item) => {
                    const customerName =
                      item.customer?.name ||
                      item.customer?.email ||
                      "Customer";
                    return (
                      <tr
                        key={item._id}
                        className="transition-colors hover:bg-emerald-50/20"
                      >
                        <td className="px-5 py-4 font-mono text-xs font-semibold text-zinc-900">
                          {item.requestNumber}
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium text-zinc-900">
                            {customerName}
                          </p>
                          {item.customer?.email && item.customer?.name ? (
                            <p className="text-xs text-zinc-500">
                              {item.customer.email}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-5 py-4 text-zinc-700">
                          <p>
                            {formatDate(
                              item.scheduledDate || item.preferredDate
                            )}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {item.scheduledTimeSlot || item.timeSlot}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-zinc-900">{item.pickupAddress}</p>
                          <p className="text-xs text-zinc-500">
                            {item.serviceArea}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClasses(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            href={`/operator/requests/${item._id}`}
                            className="inline-flex h-8 items-center rounded-full border border-emerald-200 bg-white px-3.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
                          >
                            View Details
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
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
