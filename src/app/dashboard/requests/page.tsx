"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { CustomerGuard } from "@/components/dashboard/customer-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { apiFetch } from "@/lib/auth";
import {
  COLLECTION_STATUS_LIST,
  PAYMENT_STATUS_LIST,
  formatDate,
  getPaymentBadgeClasses,
  getStatusBadgeClasses,
  readApiError,
  type CollectionRecord,
  type PaginationMeta,
} from "@/lib/collections";

const PAGE_LIMIT = 10;

export default function CustomerRequestsPage() {
  const [requests, setRequests] = useState<CollectionRecord[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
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

    async function fetchRequests() {
      const params = new URLSearchParams({
        sortBy: "createdAt",
        sortOrder,
        page: String(page),
        limit: String(PAGE_LIMIT),
      });

      if (searchQuery) params.set("search", searchQuery);
      if (statusFilter) params.set("status", statusFilter);
      if (paymentFilter) params.set("paymentStatus", paymentFilter);

      try {
        const response = await apiFetch(
          `/api/collections/my?${params.toString()}`
        );
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `Failed to load requests (status ${response.status})`
            )
          );
        }

        const data = (await response.json()) as {
          collections?: CollectionRecord[];
          pagination?: PaginationMeta;
        };
        if (!active) return;

        setRequests(Array.isArray(data.collections) ? data.collections : []);
        if (data.pagination) {
          setPagination(data.pagination);
        }
        setLoadState("ready");
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load your collection requests."
        );
        setLoadState("error");
      }
    }

    fetchRequests();

    return () => {
      active = false;
    };
  }, [searchQuery, statusFilter, paymentFilter, sortOrder, page, reloadKey]);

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
    setPaymentFilter("");
    setSortOrder("desc");
    setPage(1);
    setLoadState("loading");
  }

  const hasActiveFilters = Boolean(
    searchQuery || statusFilter || paymentFilter || sortOrder !== "desc"
  );

  return (
    <CustomerGuard>
      <DashboardShell
        title="My Collection Requests"
        subtitle="Track, filter, and manage your scheduled and past waste pickups."
      >
        {/* Filter & Search Toolbar */}
        <section className="mb-6 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs sm:p-5">
          <form
            onSubmit={handleSearchSubmit}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
          >
            <div className="sm:col-span-2">
              <label htmlFor="req-search" className="sr-only">
                Search by request number
              </label>
              <div className="flex gap-2">
                <input
                  id="req-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by request number (e.g. ECO-...)"
                  className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
                />
                <button
                  type="submit"
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  Search
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="req-status" className="sr-only">
                Filter by status
              </label>
              <select
                id="req-status"
                value={statusFilter}
                onChange={(e) => {
                  setPage(1);
                  setLoadState("loading");
                  setStatusFilter(e.target.value);
                }}
                className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-emerald-600"
              >
                <option value="">All Statuses</option>
                {COLLECTION_STATUS_LIST.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="req-payment" className="sr-only">
                Filter by payment status
              </label>
              <select
                id="req-payment"
                value={paymentFilter}
                onChange={(e) => {
                  setPage(1);
                  setLoadState("loading");
                  setPaymentFilter(e.target.value);
                }}
                className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-emerald-600"
              >
                <option value="">All Payments</option>
                {PAYMENT_STATUS_LIST.map((ps) => (
                  <option key={ps} value={ps}>
                    {ps}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="req-sort" className="sr-only">
                Sort by request date
              </label>
              <select
                id="req-sort"
                value={sortOrder}
                onChange={(e) => {
                  setPage(1);
                  setLoadState("loading");
                  setSortOrder(e.target.value === "asc" ? "asc" : "desc");
                }}
                className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-emerald-600"
              >
                <option value="desc">Newest First</option>
                <option value="asc">Oldest First</option>
              </select>
            </div>
          </form>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
            <span>
              {pagination.total}{" "}
              {pagination.total === 1 ? "request" : "requests"} found
            </span>
            <div className="flex items-center gap-3">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="font-medium text-emerald-700 hover:underline"
                >
                  Clear filters
                </button>
              ) : null}
              <Link
                href="/dashboard/request-pickup"
                className="inline-flex h-8 items-center rounded-full bg-emerald-600 px-3.5 font-semibold text-white hover:bg-emerald-700"
              >
                + Request Pickup
              </Link>
            </div>
          </div>
        </section>

        {/* Requests Content */}
        {loadState === "loading" ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-24 animate-pulse rounded-2xl border border-emerald-100 bg-white"
              />
            ))}
          </div>
        ) : loadState === "error" ? (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center"
          >
            <h2 className="text-base font-semibold text-zinc-900">
              Unable to load collection requests
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">{errorMessage}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Retry
            </button>
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-10 text-center">
            <h2 className="text-base font-semibold text-zinc-900">
              {hasActiveFilters
                ? "No matching collection requests"
                : "You haven't submitted any pickup requests yet"}
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              {hasActiveFilters
                ? "Try adjusting your search or filter selections."
                : "Schedule your first waste pickup to start tracking collections."}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex h-10 items-center rounded-full border border-emerald-200 px-5 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
                >
                  Reset Filters
                </button>
              ) : null}
              <Link
                href="/dashboard/request-pickup"
                className="inline-flex h-10 items-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Request Pickup
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-emerald-100 bg-white shadow-xs">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-emerald-100 bg-emerald-50/50 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                  <tr>
                    <th className="px-5 py-3.5">Request #</th>
                    <th className="px-5 py-3.5">Categories</th>
                    <th className="px-5 py-3.5">Est. Weight</th>
                    <th className="px-5 py-3.5">Pickup Date</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Payment</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {requests.map((item) => {
                    const categoryNames = Array.isArray(item.items)
                      ? item.items.map((i) => i.categoryName).filter(Boolean)
                      : [];
                    return (
                      <tr
                        key={item._id}
                        className="transition-colors hover:bg-emerald-50/20"
                      >
                        <td className="px-5 py-4 font-mono text-xs font-semibold text-zinc-900">
                          {item.requestNumber}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-1">
                            {categoryNames.map((name) => (
                              <span
                                key={name}
                                className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                              >
                                {name}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-5 py-4 font-mono text-zinc-700">
                          {item.totalEstimatedWeightKg.toFixed(2)} kg
                        </td>
                        <td className="px-5 py-4 text-zinc-700">
                          {formatDate(item.scheduledDate || item.preferredDate)}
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
                        <td className="px-5 py-4">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${getPaymentBadgeClasses(
                              item.paymentStatus
                            )}`}
                          >
                            {item.paymentStatus}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            href={`/dashboard/requests/${item._id}`}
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
              <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-white px-5 py-3 text-sm">
                <p className="text-xs text-zinc-600">
                  Page{" "}
                  <span className="font-semibold text-zinc-900">
                    {pagination.page}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-zinc-900">
                    {pagination.totalPages}
                  </span>
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => {
                      setLoadState("loading");
                      setPage((p) => Math.max(1, p - 1));
                    }}
                    className="inline-flex h-9 items-center rounded-full border border-zinc-200 px-4 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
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
                    className="inline-flex h-9 items-center rounded-full border border-zinc-200 px-4 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </DashboardShell>
    </CustomerGuard>
  );
}
