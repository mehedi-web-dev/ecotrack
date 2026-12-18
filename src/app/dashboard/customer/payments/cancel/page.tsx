"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CustomerGuard } from "@/components/dashboard/customer-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { apiFetch } from "@/lib/auth";
import type { CollectionRecord } from "@/lib/collections";

function PaymentCancelContent() {
  const searchParams = useSearchParams();
  const requestId = searchParams.get("request_id") ?? "";

  const [collection, setCollection] = useState<CollectionRecord | null>(null);
  const [loading, setLoading] = useState(Boolean(requestId));

  useEffect(() => {
    if (!requestId) return;
    let active = true;

    async function fetchRequest() {
      try {
        const response = await apiFetch(`/api/collections/my/${requestId}`);
        if (!active) return;
        if (response.ok) {
          const data = (await response.json()) as {
            collection?: CollectionRecord;
          };
          if (data.collection) {
            setCollection(data.collection);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchRequest();

    return () => {
      active = false;
    };
  }, [requestId]);

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-xs">
      <h2 className="text-xl font-bold text-zinc-900">
        Stripe Checkout Cancelled
      </h2>
      <p className="mt-2 text-sm text-zinc-600">
        No payment was completed. You can return to your collection request and
        retry payment whenever you&apos;re ready.
      </p>

      {loading ? (
        <div className="mx-auto mt-4 h-6 w-48 animate-pulse rounded bg-emerald-50" />
      ) : collection ? (
        <p className="mt-3 text-xs text-zinc-600">
          Request{" "}
          <strong className="font-mono text-zinc-900">
            {collection.requestNumber}
          </strong>{" "}
          current payment status:{" "}
          <strong className="text-zinc-900">{collection.paymentStatus}</strong>
        </p>
      ) : null}

      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        {requestId ? (
          <Link
            href={`/dashboard/requests/${requestId}`}
            className="inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Return to Request Details
          </Link>
        ) : null}
        <Link
          href="/dashboard/requests"
          className="inline-flex h-10 items-center justify-center rounded-full border border-emerald-200 px-6 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
        >
          View My Requests
        </Link>
      </div>
    </div>
  );
}

export default function CustomerPaymentCancelPage() {
  return (
    <CustomerGuard>
      <DashboardShell
        title="Payment Cancelled"
        subtitle="Your Stripe Checkout session was cancelled before completion."
      >
        <Suspense
          fallback={
            <div className="mx-auto h-48 max-w-xl animate-pulse rounded-2xl bg-white" />
          }
        >
          <PaymentCancelContent />
        </Suspense>
      </DashboardShell>
    </CustomerGuard>
  );
}
