"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CustomerGuard } from "@/components/dashboard/customer-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { apiFetch } from "@/lib/auth";
import {
  formatDate,
  getPaymentBadgeClasses,
  readApiError,
  type PaginationMeta,
  type PaymentRecord,
} from "@/lib/collections";

const PAGE_LIMIT = 10;

export default function CustomerPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 1,
  });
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

    async function loadPayments() {
      try {
        const response = await apiFetch(
          `/api/payments/my?page=${page}&limit=${PAGE_LIMIT}`
        );
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `Failed to load payment history (status ${response.status})`
            )
          );
        }

        const data = (await response.json()) as {
          payments?: PaymentRecord[];
          pagination?: PaginationMeta;
        };
        if (!active) return;

        setPayments(Array.isArray(data.payments) ? data.payments : []);
        if (data.pagination) {
          setPagination(data.pagination);
        }
        setLoadState("ready");
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load your payment history."
        );
        setLoadState("error");
      }
    }

    loadPayments();

    return () => {
      active = false;
    };
  }, [page, reloadKey]);

  return (
    <CustomerGuard>
      <DashboardShell
        title="Payment History"
        subtitle="Review your confirmed Stripe collection payments and receipts."
      >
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
              Unable to load payment history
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
        ) : payments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-10 text-center">
            <h2 className="text-base font-semibold text-zinc-900">
              No payments recorded yet
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              Once a collected pickup is paid through Stripe Checkout and
              confirmed by our webhook, it will appear here.
            </p>
            <Link
              href="/dashboard/requests"
              className="mt-5 inline-flex h-10 items-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              View My Requests
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-emerald-100 bg-white shadow-xs">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-emerald-100 bg-emerald-50/50 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                  <tr>
                    <th className="px-5 py-3.5">Request #</th>
                    <th className="px-5 py-3.5">Amount</th>
                    <th className="px-5 py-3.5">Currency</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Payment Date</th>
                    <th className="px-5 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {payments.map((payment) => (
                    <tr
                      key={payment._id}
                      className="transition-colors hover:bg-emerald-50/20"
                    >
                      <td className="px-5 py-4 font-mono text-xs font-semibold text-zinc-900">
                        {payment.requestNumber}
                      </td>
                      <td className="px-5 py-4 font-mono font-semibold text-zinc-900">
                        {payment.amount.toFixed(2)}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs uppercase text-zinc-700">
                        {payment.currency}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${getPaymentBadgeClasses(
                            payment.status
                          )}`}
                        >
                          {payment.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-zinc-700">
                        {formatDate(payment.paidAt || payment.createdAt)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/dashboard/requests/${payment.collectionId}`}
                          className="inline-flex h-8 items-center rounded-full border border-emerald-200 bg-white px-3.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
                        >
                          View Request
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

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
                  </span>{" "}
                  ({pagination.total} total)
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
      </DashboardShell>
    </CustomerGuard>
  );
}
