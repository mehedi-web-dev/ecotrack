"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminShell } from "@/components/admin/admin-shell";
import { apiFetch } from "@/lib/auth";
import { useAdminOperators } from "@/lib/use-admin-operators";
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

export default function AdminCollectionsPage() {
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
  const [paymentFilter, setPaymentFilter] = useState("");
  const [operatorFilter, setOperatorFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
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

  const retry = useCallback(() => {
    setLoadState("loading");
    setErrorMessage("");
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadCollections() {
      const params = new URLSearchParams({
        sortBy,
        sortOrder,
        page: String(page),
        limit: String(PAGE_LIMIT),
      });

      if (searchQuery) params.set("search", searchQuery);
      if (statusFilter) params.set("status", statusFilter);
      if (paymentFilter) params.set("paymentStatus", paymentFilter);
      if (operatorFilter) params.set("operatorId", operatorFilter);

      try {
        const response = await apiFetch(
          `/api/admin/collections?${params.toString()}`
        );
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `Failed to load collection requests (status ${response.status})`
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
            : "Unable to load collection requests."
        );
        setLoadState("error");
      }
    }

    loadCollections();

    return () => {
      active = false;
    };
  }, [
    searchQuery,
    statusFilter,
    paymentFilter,
    operatorFilter,
    sortBy,
    sortOrder,
    page,
    reloadKey,
  ]);

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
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
    setOperatorFilter("");
    setSortBy("createdAt");
    setSortOrder("desc");
    setPage(1);
    setLoadState("loading");
  }

  const hasActiveFilters = Boolean(
    searchQuery ||
      statusFilter ||
      paymentFilter ||
      operatorFilter ||
      sortBy !== "createdAt" ||
      sortOrder !== "desc"
  );

  return (
    <AdminGuard>
      <AdminShell
        title="Collection Requests"
        subtitle="Review, approve, reject, and assign operators across all customer pickup requests."
      >
        {/* Filter & Search Toolbar */}
        <section className="mb-6 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs sm:p-5">
          <form
            onSubmit={handleFilterSubmit}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6"
          >
            <div className="sm:col-span-2">
              <label htmlFor="adm-search" className="sr-only">
                Search by request number or customer name
              </label>
              <input
                id="adm-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search request # or customer"
                className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="adm-operator" className="sr-only">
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
                  id="adm-operator"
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
                      : operators.length === 0
                        ? "No operators found"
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

            <div>
              <label htmlFor="adm-status" className="sr-only">
                Filter by request status
              </label>
              <select
                id="adm-status"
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
              <label htmlFor="adm-payment" className="sr-only">
                Filter by payment status
              </label>
              <select
                id="adm-payment"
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

            <div className="flex gap-2">
              <button
                type="submit"
                className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Apply
              </button>
            </div>
          </form>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3 text-xs text-zinc-500">
            <span>
              {pagination.total}{" "}
              {pagination.total === 1 ? "request" : "requests"} found
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Sort field"
                value={sortBy}
                onChange={(e) => {
                  setPage(1);
                  setLoadState("loading");
                  setSortBy(e.target.value);
                }}
                className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-700 outline-none focus:border-emerald-600"
              >
                <option value="createdAt">Sort: Created Date</option>
                <option value="preferredDate">Sort: Pickup Date</option>
                <option value="estimatedFee">Sort: Est. Fee</option>
                <option value="finalFee">Sort: Final Fee</option>
                <option value="totalEstimatedWeightKg">Sort: Weight</option>
                <option value="status">Sort: Status</option>
              </select>

              <select
                aria-label="Sort order"
                value={sortOrder}
                onChange={(e) => {
                  setPage(1);
                  setLoadState("loading");
                  setSortOrder(e.target.value === "asc" ? "asc" : "desc");
                }}
                className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-700 outline-none focus:border-emerald-600"
              >
                <option value="desc">Descending</option>
                <option value="asc">Ascending</option>
              </select>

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
              Unable to load collection requests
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
                ? "No matching collection requests"
                : "No collection requests submitted yet"}
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              {hasActiveFilters
                ? "Try adjusting your search or filter selections."
                : "Customer pickup requests will appear here as they are created."}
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
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead className="border-b border-emerald-100 bg-emerald-50/50 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                  <tr>
                    <th className="px-4 py-3.5">Request #</th>
                    <th className="px-4 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Pickup Date</th>
                    <th className="px-4 py-3.5">Est. Weight</th>
                    <th className="px-4 py-3.5">Fee</th>
                    <th className="px-4 py-3.5">Assigned Operator</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Payment</th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {collections.map((item) => {
                    const customerName =
                      item.customer?.name ||
                      item.customer?.email ||
                      "Customer";
                    const operatorDisplay =
                      item.assignedOperator?.name ||
                      item.assignedOperator?.email ||
                      (item.assignedOperatorId
                        ? item.assignedOperatorId
                        : "Unassigned");
                    const displayFee =
                      item.finalFee !== undefined
                        ? item.finalFee
                        : item.estimatedFee;

                    return (
                      <tr
                        key={item._id}
                        className="transition-colors hover:bg-emerald-50/20"
                      >
                        <td className="px-4 py-4 font-mono text-xs font-semibold text-zinc-900">
                          {item.requestNumber}
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-medium text-zinc-900">
                            {customerName}
                          </p>
                          {item.customer?.email && item.customer?.name ? (
                            <p className="text-xs text-zinc-500">
                              {item.customer.email}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-4 text-zinc-700">
                          {formatDate(item.scheduledDate || item.preferredDate)}
                        </td>
                        <td className="px-4 py-4 font-mono text-zinc-700">
                          {item.totalEstimatedWeightKg.toFixed(2)} kg
                        </td>
                        <td className="px-4 py-4 font-mono font-semibold text-zinc-900">
                          ${displayFee.toFixed(2)}
                        </td>
                        <td className="px-4 py-4 text-xs text-zinc-700">
                          {operatorDisplay}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClasses(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${getPaymentBadgeClasses(
                              item.paymentStatus
                            )}`}
                          >
                            {item.paymentStatus}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <Link
                            href={`/admin/collections/${item._id}`}
                            className="inline-flex h-8 items-center rounded-full border border-emerald-200 bg-white px-3.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
                          >
                            Manage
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
      </AdminShell>
    </AdminGuard>
  );
}
