"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CustomerGuard } from "@/components/dashboard/customer-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { apiFetch } from "@/lib/auth";
import {
  formatDate,
  readApiError,
  type PaymentRecord,
} from "@/lib/collections";

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") ?? "";

  const [matchedPayment, setMatchedPayment] = useState<PaymentRecord | null>(
    null
  );
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => {
    setStatus("loading");
    setErrorMessage("");
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function verifyPaymentFromBackend() {
      try {
        const response = await apiFetch("/api/payments/my?page=1&limit=20");
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `Failed to verify payment status (status ${response.status})`
            )
          );
        }

        const data = (await response.json()) as {
          payments?: PaymentRecord[];
        };
        if (!active) return;

        const list = Array.isArray(data.payments) ? data.payments : [];
        const match = sessionId
          ? list.find((p) => p.stripeSessionId === sessionId) ?? null
          : null;

        setMatchedPayment(match);
        setStatus("ready");
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to verify payment confirmation right now."
        );
        setStatus("error");
      }
    }

    verifyPaymentFromBackend();

    return () => {
      active = false;
    };
  }, [sessionId, reloadKey]);

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-emerald-100 bg-white p-8 text-center shadow-xs">
      {status === "loading" ? (
        <div className="flex flex-col items-center gap-3">
          <div
            className="h-7 w-7 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-zinc-700">
            Checking backend payment confirmation...
          </p>
        </div>
      ) : status === "error" ? (
        <div role="alert" className="space-y-4">
          <h2 className="text-lg font-semibold text-zinc-900">
            Unable to verify payment status
          </h2>
          <p className="text-sm text-zinc-600">{errorMessage}</p>
          <button
            type="button"
            onClick={retry}
            className="inline-flex h-10 items-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Check Again
          </button>
        </div>
      ) : matchedPayment && matchedPayment.status === "PAID" ? (
        <div className="space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-xl font-bold text-emerald-700">
            ✓
          </div>
          <h2 className="text-2xl font-bold text-zinc-900">
            Payment Confirmed
          </h2>
          <p className="text-sm text-zinc-600">
            Your payment for request{" "}
            <strong className="font-mono text-zinc-900">
              {matchedPayment.requestNumber}
            </strong>{" "}
            ({matchedPayment.amount.toFixed(2)}{" "}
            {matchedPayment.currency.toUpperCase()}) was confirmed on{" "}
            {formatDate(matchedPayment.paidAt || matchedPayment.createdAt)}.
          </p>
          <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
            <Link
              href={`/dashboard/requests/${matchedPayment.collectionId}`}
              className="inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              View Request Details
            </Link>
            <Link
              href="/dashboard/payments"
              className="inline-flex h-10 items-center justify-center rounded-full border border-emerald-200 px-6 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              Payment History
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-zinc-900">
            Checkout Returned — Awaiting Webhook Confirmation
          </h2>
          <p className="text-sm leading-relaxed text-zinc-600">
            Stripe redirected you back, but payment confirmation is finalized by
            our backend webhook and may take a short time. Refresh below or
            check your request details to verify the actual payment status.
          </p>
          <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={retry}
              className="inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Refresh Status
            </button>
            <Link
              href="/dashboard/payments"
              className="inline-flex h-10 items-center justify-center rounded-full border border-emerald-200 px-6 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              View Payment History
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CustomerPaymentSuccessPage() {
  return (
    <CustomerGuard>
      <DashboardShell
        title="Payment Return"
        subtitle="Verifying your Stripe Checkout session against EcoTrack records."
      >
        <Suspense
          fallback={
            <div className="mx-auto h-48 max-w-xl animate-pulse rounded-2xl bg-white" />
          }
        >
          <PaymentSuccessContent />
        </Suspense>
      </DashboardShell>
    </CustomerGuard>
  );
}
