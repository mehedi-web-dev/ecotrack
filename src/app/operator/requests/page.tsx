"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { OperatorGuard } from "@/components/operator/operator-guard";
import { OperatorShell } from "@/components/operator/operator-shell";
import { apiFetch } from "@/lib/auth";

const OPERATOR_FILTER_STATUSES = [
  "ASSIGNED",
  "SCHEDULED",
  "COLLECTED",
  "COMPLETED",
] as const;

export default function OperatorAssignedRequestsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [apiStatus, setApiStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [apiError, setApiError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => {
    setApiStatus("loading");
    setApiError("");
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function verifyOperatorAccess() {
      try {
        const response = await apiFetch("/api/protected/operator");
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            `Backend operator check returned status ${response.status}`
          );
        }

        setApiStatus("ready");
      } catch (err) {
        if (!active) return;
        setApiError(
          err instanceof Error
            ? err.message
            : "Unable to verify authenticated operator API access."
        );
        setApiStatus("error");
      }
    }

    verifyOperatorAccess();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
  }

  return (
    <OperatorGuard>
      <OperatorShell
        title="Assigned Requests"
        subtitle="Review pickup requests assigned to your collection route."
      >
        {/* Search, Filter & Pagination Toolbar */}
        <section className="mb-6 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs sm:p-5">
          <form
            onSubmit={handleSearchSubmit}
            className="grid gap-3 sm:grid-cols-3"
          >
            <div className="sm:col-span-2">
              <label htmlFor="op-search" className="sr-only">
                Search assigned requests
              </label>
              <div className="flex gap-2">
                <input
                  id="op-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by request number, customer, or address"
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
                  setStatusFilter(e.target.value);
                }}
                className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-emerald-600"
              >
                <option value="">All Assigned Statuses</option>
                {OPERATOR_FILTER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </form>
        </section>

        {/* Table Skeleton / Error / Empty State */}
        {apiStatus === "loading" ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-20 animate-pulse rounded-2xl border border-emerald-100 bg-white"
              />
            ))}
          </div>
        ) : apiStatus === "error" ? (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center"
          >
            <h2 className="text-base font-semibold text-zinc-900">
              Unable to connect to operator backend
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">{apiError}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 inline-flex h-10 items-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-emerald-100 bg-white shadow-xs">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-emerald-100 bg-emerald-50/50 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                  <tr>
                    <th className="px-5 py-3.5">Request #</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Pickup Address</th>
                    <th className="px-5 py-3.5">Preferred Date</th>
                    <th className="px-5 py-3.5">Categories</th>
                    <th className="px-5 py-3.5">Est. Weight</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center">
                      <p className="text-sm font-semibold text-zinc-900">
                        No assigned collection requests available
                      </p>
                      <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-zinc-600">
                        The backend operator assigned-requests endpoint is not
                        yet implemented in ecotrack-server. Once available,
                        assigned pickups with customer details, addresses, and
                        weights will appear here.
                      </p>
                      <Link
                        href="/operator/dashboard"
                        className="mt-4 inline-flex h-9 items-center rounded-full border border-emerald-200 bg-emerald-50 px-4 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                      >
                        Back to Overview
                      </Link>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-white px-5 py-3 text-xs text-zinc-500">
              <span>Page {page} of 1</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled
                  className="inline-flex h-8 items-center rounded-full border border-zinc-200 px-3.5 font-medium opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled
                  className="inline-flex h-8 items-center rounded-full border border-zinc-200 px-3.5 font-medium opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </OperatorShell>
    </OperatorGuard>
  );
}
