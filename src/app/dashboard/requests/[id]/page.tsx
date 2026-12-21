"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CustomerGuard } from "@/components/dashboard/customer-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { RecyclingSummaryCards } from "@/components/recycling/recycling-summary-cards";
import { apiFetch } from "@/lib/auth";
import {
  CANCELLABLE_COLLECTION_STATUSES,
  RECYCLING_ELIGIBLE_STATUSES,
  TIMELINE_STEPS,
  formatDate,
  getPaymentBadgeClasses,
  getRecyclingBadgeClasses,
  getStatusBadgeClasses,
  readApiError,
  type AssignedOperatorInfo,
  type CollectionRecord,
  type CustomerRecyclingResponse,
} from "@/lib/collections";

function formatOperatorDisplay(
  operator?: AssignedOperatorInfo | string,
  operatorName?: string
): string | null {
  if (typeof operator === "string" && operator.trim()) {
    return operator.trim();
  }
  if (operator && typeof operator === "object") {
    const parts = [operator.name, operator.email, operator.phone].filter(
      (v): v is string => typeof v === "string" && v.trim().length > 0
    );
    if (parts.length > 0) return parts.join(" • ");
  }
  if (typeof operatorName === "string" && operatorName.trim()) {
    return operatorName.trim();
  }
  return null;
}

export default function CustomerRequestDetailsPage() {
  const params = useParams<{ id: string }>();
  const requestId = params?.id;

  const [collection, setCollection] = useState<CollectionRecord | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [recyclingData, setRecyclingData] =
    useState<CustomerRecyclingResponse | null>(null);
  const [recyclingState, setRecyclingState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [recyclingError, setRecyclingError] = useState("");
  const [recyclingReloadKey, setRecyclingReloadKey] = useState(0);

  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [isStartingCheckout, setIsStartingCheckout] = useState(false);
  const [cancelFeedback, setCancelFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const refreshDetails = useCallback(() => {
    setLoadState("loading");
    setErrorMessage("");
    setReloadKey((prev) => prev + 1);
  }, []);

  const retryRecycling = useCallback(() => {
    setRecyclingState("loading");
    setRecyclingError("");
    setRecyclingReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!requestId) return;
    let active = true;

    async function fetchDetails() {
      try {
        const response = await apiFetch(`/api/collections/my/${requestId}`);
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `Failed to load request details (status ${response.status})`
            )
          );
        }

        const data = (await response.json()) as {
          collection?: CollectionRecord;
        };
        if (!active) return;

        if (!data.collection) {
          throw new Error("Collection request not found.");
        }

        setCollection(data.collection);
        setLoadState("ready");
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load collection request details."
        );
        setLoadState("error");
      }
    }

    fetchDetails();

    return () => {
      active = false;
    };
  }, [requestId, reloadKey]);

  const isRecyclingEligible = Boolean(
    collection && RECYCLING_ELIGIBLE_STATUSES.has(collection.status)
  );

  useEffect(() => {
    if (!requestId || !isRecyclingEligible) return;
    let active = true;

    async function fetchRecyclingSummary() {
      try {
        const response = await apiFetch(
          `/api/collections/my/${requestId}/recycling`
        );
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `Failed to load recycling summary (status ${response.status})`
            )
          );
        }

        const data = (await response.json()) as CustomerRecyclingResponse;
        if (!active) return;

        setRecyclingData(data);
        setRecyclingState("ready");
      } catch (err) {
        if (!active) return;
        setRecyclingError(
          err instanceof Error
            ? err.message
            : "Unable to load recycling summary."
        );
        setRecyclingState("error");
      }
    }

    fetchRecyclingSummary();

    return () => {
      active = false;
    };
  }, [requestId, isRecyclingEligible, recyclingReloadKey]);

  async function handleConfirmCancel() {
    if (!requestId || isCancelling) return;
    setIsCancelling(true);
    setCancelFeedback(null);

    try {
      const trimmedReason = cancelReason.trim();
      const response = await apiFetch(
        `/api/collections/my/${requestId}/cancel`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            trimmedReason ? { cancellationReason: trimmedReason } : {}
          ),
        }
      );

      if (!response.ok) {
        setCancelFeedback({
          type: "error",
          message: await readApiError(
            response,
            "Unable to cancel this collection request."
          ),
        });
        setIsCancelling(false);
        return;
      }

      setShowCancelConfirm(false);
      setCancelReason("");
      setCancelFeedback({
        type: "success",
        message: "Collection request cancelled successfully.",
      });
      refreshDetails();
    } catch {
      setCancelFeedback({
        type: "error",
        message: "Network error while cancelling collection request.",
      });
    } finally {
      setIsCancelling(false);
    }
  }

  const canPay = Boolean(
    collection &&
      collection.status === "COLLECTED" &&
      collection.paymentStatus === "UNPAID"
  );

  async function handlePayNow() {
    if (!collection || !canPay || isStartingCheckout) return;
    setIsStartingCheckout(true);
    setCancelFeedback(null);

    try {
      const response = await apiFetch("/api/payments/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collectionId: collection._id }),
      });

      if (!response.ok) {
        setCancelFeedback({
          type: "error",
          message: await readApiError(
            response,
            "Unable to start Stripe Checkout session."
          ),
        });
        setIsStartingCheckout(false);
        return;
      }

      const data = (await response.json()) as { url?: string };
      if (!data.url) {
        setCancelFeedback({
          type: "error",
          message: "Stripe Checkout URL was not returned by the server.",
        });
        setIsStartingCheckout(false);
        return;
      }

      window.location.assign(data.url);
    } catch {
      setCancelFeedback({
        type: "error",
        message: "Network error while starting payment checkout.",
      });
      setIsStartingCheckout(false);
    }
  }

  const canCancel = Boolean(
    collection && CANCELLABLE_COLLECTION_STATUSES.has(collection.status)
  );
  const currentTimelineIndex = collection
    ? TIMELINE_STEPS.indexOf(
        collection.status as (typeof TIMELINE_STEPS)[number]
      )
    : -1;
  const operatorDisplay = collection
    ? formatOperatorDisplay(collection.operator, collection.operatorName)
    : null;
  const hasActualWeights = Boolean(
    collection &&
      (collection.totalActualWeightKg !== undefined ||
        collection.items.some((item) => item.actualWeightKg !== undefined))
  );

  return (
    <CustomerGuard>
      <DashboardShell
        title={
          collection
            ? `Request ${collection.requestNumber}`
            : "Collection Request Details"
        }
        subtitle="Inspect waste items, schedule, pricing, and live collection progress."
      >
        <div className="mb-6">
          <Link
            href="/dashboard/requests"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline"
          >
            &larr; Back to My Requests
          </Link>
        </div>

        {cancelFeedback ? (
          <div
            role="alert"
            className={`mb-6 rounded-2xl border px-4 py-3 text-sm ${
              cancelFeedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {cancelFeedback.message}
          </div>
        ) : null}

        {loadState === "loading" ? (
          <div className="space-y-4">
            <div className="h-32 animate-pulse rounded-2xl bg-white" />
            <div className="h-56 animate-pulse rounded-2xl bg-white" />
          </div>
        ) : loadState === "error" || !collection ? (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center"
          >
            <h2 className="text-base font-semibold text-zinc-900">
              Unable to load request details
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">{errorMessage}</p>
            <button
              type="button"
              onClick={refreshDetails}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header Summary + Statuses + Cancel Action */}
            <section className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-lg font-bold text-zinc-900">
                    {collection.requestNumber}
                  </span>
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-semibold ${getStatusBadgeClasses(
                      collection.status
                    )}`}
                  >
                    {collection.status}
                  </span>
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-semibold ${getPaymentBadgeClasses(
                      collection.paymentStatus
                    )}`}
                  >
                    {collection.paymentStatus}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-zinc-500">
                  Created on {formatDate(collection.createdAt)}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {canPay ? (
                  <button
                    type="button"
                    disabled={isStartingCheckout}
                    onClick={handlePayNow}
                    className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {isStartingCheckout ? "Redirecting to Stripe..." : "Pay Now"}
                  </button>
                ) : null}
                {canCancel ? (
                  <button
                    type="button"
                    onClick={() => setShowCancelConfirm(true)}
                    className="inline-flex h-10 shrink-0 items-center justify-center rounded-full border border-red-200 bg-white px-5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50"
                  >
                    Cancel Request
                  </button>
                ) : null}
              </div>
            </section>

            {/* Visual Status Timeline */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
              <h2 className="text-base font-semibold text-zinc-900">
                Collection Status Timeline
              </h2>

              {collection.status === "CANCELLED" ? (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50/70 p-4 text-sm text-red-800">
                  <p className="font-semibold">This request was cancelled.</p>
                  {collection.cancelledAt ? (
                    <p className="mt-1 text-xs">
                      Cancelled on {formatDate(collection.cancelledAt)}
                    </p>
                  ) : null}
                  {collection.cancellationReason ? (
                    <p className="mt-1 text-xs">
                      Reason: {collection.cancellationReason}
                    </p>
                  ) : null}
                </div>
              ) : (
                <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {TIMELINE_STEPS.map((stepStatus, idx) => {
                    const reached =
                      currentTimelineIndex >= 0 && idx <= currentTimelineIndex;
                    const isCurrent = stepStatus === collection.status;
                    return (
                      <li
                        key={stepStatus}
                        className={`rounded-xl border p-3 text-center transition-colors ${
                          isCurrent
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : reached
                              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                              : "border-zinc-200 bg-zinc-50/50 text-zinc-400"
                        }`}
                      >
                        <p className="text-[11px] font-bold tracking-wider">
                          {stepStatus}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            {/* Waste Categories & Weights */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
              <h2 className="text-base font-semibold text-zinc-900">
                Waste Categories &amp; Quantities
              </h2>

              <div className="mt-4 overflow-x-auto rounded-xl border border-emerald-100">
                <table className="w-full min-w-[540px] text-left text-sm">
                  <thead className="bg-emerald-50/60 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                    <tr>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Unit Price</th>
                      <th className="px-4 py-3">Est. Weight</th>
                      {hasActualWeights ? (
                        <th className="px-4 py-3">Actual Weight</th>
                      ) : null}
                      <th className="px-4 py-3 text-right">Est. Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {collection.items.map((item, idx) => (
                      <tr key={`${item.categoryId}-${idx}`}>
                        <td className="px-4 py-3 font-medium text-zinc-900">
                          {item.categoryName}
                        </td>
                        <td className="px-4 py-3 font-mono text-zinc-700">
                          ${item.pricePerKg.toFixed(2)}/kg
                        </td>
                        <td className="px-4 py-3 font-mono text-zinc-700">
                          {item.estimatedWeightKg.toFixed(2)} kg
                        </td>
                        {hasActualWeights ? (
                          <td className="px-4 py-3 font-mono text-emerald-700">
                            {item.actualWeightKg !== undefined
                              ? `${item.actualWeightKg.toFixed(2)} kg`
                              : "—"}
                          </td>
                        ) : null}
                        <td className="px-4 py-3 text-right font-mono font-semibold text-zinc-900">
                          ${item.estimatedAmount.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Pickup Details, Operator, Fees, Notes */}
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
                <h2 className="text-base font-semibold text-zinc-900">
                  Pickup &amp; Operator Information
                </h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div>
                    <dt className="text-xs font-medium text-zinc-500">
                      Pickup Address
                    </dt>
                    <dd className="mt-0.5 font-medium text-zinc-900">
                      {collection.pickupAddress}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-zinc-500">
                      Service Area
                    </dt>
                    <dd className="mt-0.5 font-medium text-zinc-900">
                      {collection.serviceArea}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-zinc-500">
                      Scheduled / Preferred Date
                    </dt>
                    <dd className="mt-0.5 font-medium text-zinc-900">
                      {formatDate(
                        collection.scheduledDate || collection.preferredDate
                      )}{" "}
                      ({collection.timeSlot})
                    </dd>
                  </div>
                  {operatorDisplay ? (
                    <div>
                      <dt className="text-xs font-medium text-zinc-500">
                        Assigned Operator
                      </dt>
                      <dd className="mt-0.5 font-medium text-zinc-900">
                        {operatorDisplay}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </section>

              <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
                <h2 className="text-base font-semibold text-zinc-900">
                  Fees &amp; Summary
                </h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-zinc-600">Total Estimated Weight</dt>
                    <dd className="font-mono font-medium text-zinc-900">
                      {collection.totalEstimatedWeightKg.toFixed(2)} kg
                    </dd>
                  </div>
                  {collection.totalActualWeightKg !== undefined ? (
                    <div className="flex justify-between">
                      <dt className="text-zinc-600">Total Actual Weight</dt>
                      <dd className="font-mono font-semibold text-emerald-700">
                        {collection.totalActualWeightKg.toFixed(2)} kg
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between">
                    <dt className="text-zinc-600">Estimated Collection Fee</dt>
                    <dd className="font-mono font-semibold text-zinc-900">
                      ${collection.estimatedFee.toFixed(2)}
                    </dd>
                  </div>
                  {collection.finalFee !== undefined ? (
                    <div className="flex justify-between border-t border-zinc-100 pt-2">
                      <dt className="font-semibold text-zinc-900">
                        Final Collection Fee
                      </dt>
                      <dd className="font-mono font-bold text-emerald-700">
                        ${collection.finalFee.toFixed(2)}
                      </dd>
                    </div>
                  ) : null}
                </dl>

                {collection.instructions ||
                collection.collectionNotes ||
                typeof collection.recyclingSummary === "string" ? (
                  <div className="mt-5 space-y-3 border-t border-zinc-100 pt-4 text-sm">
                    {collection.instructions ? (
                      <div>
                        <p className="text-xs font-medium text-zinc-500">
                          Pickup Instructions
                        </p>
                        <p className="mt-0.5 whitespace-pre-line text-zinc-700">
                          {collection.instructions}
                        </p>
                      </div>
                    ) : null}
                    {collection.collectionNotes ? (
                      <div>
                        <p className="text-xs font-medium text-zinc-500">
                          Collection Notes
                        </p>
                        <p className="mt-0.5 text-zinc-700">
                          {collection.collectionNotes}
                        </p>
                      </div>
                    ) : null}
                    {typeof collection.recyclingSummary === "string" &&
                    collection.recyclingSummary ? (
                      <div>
                        <p className="text-xs font-medium text-zinc-500">
                          Recycling Summary
                        </p>
                        <p className="mt-0.5 text-zinc-700">
                          {collection.recyclingSummary}
                        </p>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </section>
            </div>

            {/* Customer Recycling Weight Breakdown */}
            {isRecyclingEligible ? (
              <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-zinc-900">
                      Recycling Weight Breakdown
                    </h2>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Recyclable and non-recyclable breakdown for your collected waste items.
                    </p>
                  </div>
                  {recyclingState === "ready" && recyclingData ? (
                    <span
                      className={`rounded-full px-3 py-0.5 text-xs font-semibold ${getRecyclingBadgeClasses(
                        recyclingData.recyclingSummary.recyclingStatus
                      )}`}
                    >
                      {recyclingData.recyclingSummary.recyclingStatus}
                    </span>
                  ) : null}
                </div>

                {recyclingState === "loading" || recyclingState === "idle" ? (
                  <div className="mt-4 space-y-3">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {Array.from({ length: 4 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="h-20 animate-pulse rounded-xl bg-emerald-50/50"
                        />
                      ))}
                    </div>
                    <div className="h-28 animate-pulse rounded-xl bg-emerald-50/30" />
                  </div>
                ) : recyclingState === "error" ? (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-5 text-center"
                  >
                    <p className="text-sm font-medium text-zinc-900">
                      Unable to load recycling summary
                    </p>
                    <p className="mt-1 text-xs text-zinc-600">
                      {recyclingError}
                    </p>
                    <button
                      type="button"
                      onClick={retryRecycling}
                      className="mt-3 inline-flex h-9 items-center rounded-full bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Retry
                    </button>
                  </div>
                ) : !recyclingData || recyclingData.items.length === 0 ? (
                  <div className="mt-4 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/20 p-6 text-center text-sm text-zinc-600">
                    No recycling breakdown items are available for this request yet.
                  </div>
                ) : (
                  <div className="mt-4 space-y-4">
                    <RecyclingSummaryCards
                      summary={recyclingData.recyclingSummary}
                    />

                    <div className="overflow-x-auto rounded-xl border border-emerald-100">
                      <table className="w-full min-w-[600px] text-left text-sm">
                        <thead className="bg-emerald-50/60 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                          <tr>
                            <th className="px-4 py-3">Category</th>
                            <th className="px-4 py-3">Collected</th>
                            <th className="px-4 py-3">Recyclable</th>
                            <th className="px-4 py-3">Non-Recyclable</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Notes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {recyclingData.items.map((item) => (
                            <tr key={String(item.categoryId)}>
                              <td className="px-4 py-3 font-medium text-zinc-900">
                                {item.categoryName}
                              </td>
                              <td className="px-4 py-3 font-mono text-zinc-700">
                                {item.actualWeightKg.toFixed(2)} kg
                              </td>
                              <td className="px-4 py-3 font-mono font-semibold text-emerald-700">
                                {item.recyclableWeightKg.toFixed(2)} kg
                              </td>
                              <td className="px-4 py-3 font-mono text-zinc-700">
                                {item.nonRecyclableWeightKg.toFixed(2)} kg
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getRecyclingBadgeClasses(
                                    item.processingStatus
                                  )}`}
                                >
                                  {item.processingStatus}
                                </span>
                                {item.processedAt ? (
                                  <p className="mt-1 text-[11px] text-zinc-500">
                                    {formatDate(item.processedAt)}
                                  </p>
                                ) : null}
                              </td>
                              <td className="px-4 py-3 text-xs text-zinc-600">
                                {item.processingNotes || "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            ) : null}
          </div>
        )}

        {/* Cancel Confirmation Modal */}
        {showCancelConfirm && collection ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs"
            onClick={() => !isCancelling && setShowCancelConfirm(false)}
          >
            <div
              className="w-full max-w-md rounded-3xl border border-emerald-100 bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h2
                id="cancel-modal-title"
                className="text-lg font-bold text-zinc-900"
              >
                Cancel Request {collection.requestNumber}?
              </h2>
              <p className="mt-2 text-sm text-zinc-600">
                This action cannot be undone. Only requests in REQUESTED,
                APPROVED, or SCHEDULED status can be cancelled.
              </p>

              <div className="mt-4 space-y-1.5">
                <label
                  htmlFor="cancel-reason"
                  className="block text-xs font-medium text-zinc-700"
                >
                  Cancellation Reason (Optional)
                </label>
                <textarea
                  id="cancel-reason"
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Let us know why you're cancelling"
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={() => setShowCancelConfirm(false)}
                  className="inline-flex h-10 items-center rounded-full border border-zinc-200 px-5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Keep Request
                </button>
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={handleConfirmCancel}
                  className="inline-flex h-10 items-center rounded-full bg-red-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
                >
                  {isCancelling ? "Cancelling..." : "Confirm Cancel"}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </DashboardShell>
    </CustomerGuard>
  );
}
