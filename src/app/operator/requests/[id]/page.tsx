"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { OperatorGuard } from "@/components/operator/operator-guard";
import { OperatorShell } from "@/components/operator/operator-shell";
import { apiFetch } from "@/lib/auth";
import {
  RECORDABLE_COLLECTION_STATUSES,
  SCHEDULABLE_COLLECTION_STATUSES,
  formatDate,
  getPaymentBadgeClasses,
  getStatusBadgeClasses,
  readApiError,
  type CollectionRecord,
} from "@/lib/collections";

const TIME_SLOTS = [
  "08:00 AM - 11:00 AM",
  "11:00 AM - 02:00 PM",
  "02:00 PM - 05:00 PM",
  "05:00 PM - 08:00 PM",
] as const;

function toDateInputValue(value?: string): string {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

export default function OperatorRequestDetailsPage() {
  const params = useParams<{ id: string }>();
  const requestId = params?.id;

  const [collection, setCollection] = useState<CollectionRecord | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Schedule form state
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTimeSlot, setScheduledTimeSlot] = useState<string>(
    TIME_SLOTS[0]
  );
  const [scheduleNotes, setScheduleNotes] = useState("");
  const [isScheduling, setIsScheduling] = useState(false);

  // Record collection form state
  const [actualWeights, setActualWeights] = useState<Record<string, string>>(
    {}
  );
  const [collectionNotes, setCollectionNotes] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [isRecording, setIsRecording] = useState(false);

  const [actionFeedback, setActionFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const refreshDetails = useCallback(() => {
    setLoadState("loading");
    setErrorMessage("");
    setReloadKey((prev) => prev + 1);
  }, []);

  const syncFormDefaults = useCallback((record: CollectionRecord) => {
    setScheduledDate(
      toDateInputValue(record.scheduledDate || record.preferredDate)
    );
    setScheduledTimeSlot(
      record.scheduledTimeSlot || record.timeSlot || TIME_SLOTS[0]
    );
    setScheduleNotes(record.scheduleNotes || "");

    const initialWeights: Record<string, string> = {};
    for (const item of record.items || []) {
      const catId = String(item.categoryId);
      initialWeights[catId] =
        item.actualWeightKg !== undefined
          ? String(item.actualWeightKg)
          : String(item.estimatedWeightKg);
    }
    setActualWeights(initialWeights);
    setCollectionNotes(record.collectionNotes || "");
    setProofUrl(record.proofUrl || "");
  }, []);

  useEffect(() => {
    if (!requestId) return;
    let active = true;

    async function loadDetails() {
      try {
        const response = await apiFetch(
          `/api/operator/collections/${requestId}`
        );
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
        syncFormDefaults(data.collection);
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

    loadDetails();

    return () => {
      active = false;
    };
  }, [requestId, reloadKey, syncFormDefaults]);

  async function handleScheduleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!requestId || !collection || isScheduling) return;
    if (!SCHEDULABLE_COLLECTION_STATUSES.has(collection.status)) return;

    if (!scheduledDate || !scheduledTimeSlot.trim()) {
      setActionFeedback({
        type: "error",
        message: "Scheduled date and time slot are required.",
      });
      return;
    }

    setIsScheduling(true);
    setActionFeedback(null);

    try {
      const response = await apiFetch(
        `/api/operator/collections/${requestId}/schedule`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            scheduledDate,
            scheduledTimeSlot: scheduledTimeSlot.trim(),
            ...(scheduleNotes.trim()
              ? { scheduleNotes: scheduleNotes.trim() }
              : {}),
          }),
        }
      );

      if (!response.ok) {
        setActionFeedback({
          type: "error",
          message: await readApiError(
            response,
            "Unable to schedule this pickup."
          ),
        });
        setIsScheduling(false);
        return;
      }

      const data = (await response.json()) as {
        collection?: CollectionRecord;
      };
      if (data.collection) {
        const merged = {
          ...data.collection,
          customer: data.collection.customer ?? collection.customer,
        };
        setCollection(merged);
        syncFormDefaults(merged);
      } else {
        refreshDetails();
      }

      setActionFeedback({
        type: "success",
        message: "Pickup schedule updated successfully.",
      });
    } catch {
      setActionFeedback({
        type: "error",
        message: "Network error while scheduling pickup.",
      });
    } finally {
      setIsScheduling(false);
    }
  }

  async function handleRecordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!requestId || !collection || isRecording) return;
    if (!RECORDABLE_COLLECTION_STATUSES.has(collection.status)) return;

    const itemsPayload: Array<{ categoryId: string; actualWeightKg: number }> =
      [];
    let totalWeight = 0;

    for (const item of collection.items) {
      const catId = String(item.categoryId);
      const raw = actualWeights[catId] ?? "";
      const parsed = Number(raw);
      if (raw.trim() === "" || !Number.isFinite(parsed) || parsed < 0) {
        setActionFeedback({
          type: "error",
          message: `Enter a valid non-negative weight (kg) for ${item.categoryName}.`,
        });
        return;
      }
      const rounded = Number(parsed.toFixed(2));
      totalWeight += rounded;
      itemsPayload.push({ categoryId: catId, actualWeightKg: rounded });
    }

    if (totalWeight <= 0) {
      setActionFeedback({
        type: "error",
        message: "Total actual collected weight must be greater than 0 kg.",
      });
      return;
    }

    setIsRecording(true);
    setActionFeedback(null);

    try {
      const response = await apiFetch(
        `/api/operator/collections/${requestId}/record`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: itemsPayload,
            ...(collectionNotes.trim()
              ? { collectionNotes: collectionNotes.trim() }
              : {}),
            ...(proofUrl.trim() ? { proofUrl: proofUrl.trim() } : {}),
          }),
        }
      );

      if (!response.ok) {
        setActionFeedback({
          type: "error",
          message: await readApiError(
            response,
            "Unable to record collection weights."
          ),
        });
        setIsRecording(false);
        return;
      }

      const data = (await response.json()) as {
        collection?: CollectionRecord;
      };
      if (data.collection) {
        const merged = {
          ...data.collection,
          customer: data.collection.customer ?? collection.customer,
        };
        setCollection(merged);
        syncFormDefaults(merged);
      } else {
        refreshDetails();
      }

      setActionFeedback({
        type: "success",
        message:
          "Collection recorded. Final weight and fee have been calculated by the backend.",
      });
    } catch {
      setActionFeedback({
        type: "error",
        message: "Network error while recording collection.",
      });
    } finally {
      setIsRecording(false);
    }
  }

  const canSchedule = Boolean(
    collection && SCHEDULABLE_COLLECTION_STATUSES.has(collection.status)
  );
  const canRecord = Boolean(
    collection && RECORDABLE_COLLECTION_STATUSES.has(collection.status)
  );
  const hasRecordedTotals = Boolean(
    collection &&
      (collection.finalWeightKg !== undefined ||
        collection.finalFee !== undefined)
  );

  return (
    <OperatorGuard>
      <OperatorShell
        title={
          collection
            ? `Request ${collection.requestNumber}`
            : "Assigned Request Details"
        }
        subtitle="Inspect customer details, schedule pickup, and record actual collected weights."
      >
        <div className="mb-6">
          <Link
            href="/operator/requests"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline"
          >
            &larr; Back to Assigned Requests
          </Link>
        </div>

        {actionFeedback ? (
          <div
            role="alert"
            className={`mb-6 rounded-2xl border px-4 py-3 text-sm ${
              actionFeedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {actionFeedback.message}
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
              className="mt-4 inline-flex h-10 items-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Status Header */}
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

              {hasRecordedTotals ? (
                <div className="flex flex-wrap gap-3">
                  {collection.finalWeightKg !== undefined ? (
                    <div className="rounded-xl bg-emerald-50 px-4 py-2">
                      <p className="text-[11px] font-medium text-emerald-700">
                        Final Weight
                      </p>
                      <p className="font-mono text-base font-bold text-emerald-900">
                        {collection.finalWeightKg.toFixed(2)} kg
                      </p>
                    </div>
                  ) : null}
                  {collection.finalFee !== undefined ? (
                    <div className="rounded-xl bg-emerald-50 px-4 py-2">
                      <p className="text-[11px] font-medium text-emerald-700">
                        Final Fee
                      </p>
                      <p className="font-mono text-base font-bold text-emerald-900">
                        ${collection.finalFee.toFixed(2)}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </section>

            {/* Customer & Pickup Information + Categories */}
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
                <h2 className="text-base font-semibold text-zinc-900">
                  Customer &amp; Pickup Information
                </h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div>
                    <dt className="text-xs font-medium text-zinc-500">
                      Customer
                    </dt>
                    <dd className="mt-0.5 font-medium text-zinc-900">
                      {collection.customer?.name ||
                        collection.customer?.email ||
                        "Customer"}
                      {collection.customer?.email &&
                      collection.customer?.name ? (
                        <span className="block text-xs font-normal text-zinc-500">
                          {collection.customer.email}
                        </span>
                      ) : null}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-zinc-500">
                      Pickup Address
                    </dt>
                    <dd className="mt-0.5 font-medium text-zinc-900">
                      {collection.pickupAddress} ({collection.serviceArea})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-zinc-500">
                      Preferred / Scheduled Pickup
                    </dt>
                    <dd className="mt-0.5 font-medium text-zinc-900">
                      {formatDate(
                        collection.scheduledDate || collection.preferredDate
                      )}{" "}
                      ({collection.scheduledTimeSlot || collection.timeSlot})
                    </dd>
                  </div>
                  {collection.instructions ? (
                    <div>
                      <dt className="text-xs font-medium text-zinc-500">
                        Customer Instructions
                      </dt>
                      <dd className="mt-0.5 whitespace-pre-line text-zinc-700">
                        {collection.instructions}
                      </dd>
                    </div>
                  ) : null}
                  {collection.scheduleNotes ? (
                    <div>
                      <dt className="text-xs font-medium text-zinc-500">
                        Schedule Notes
                      </dt>
                      <dd className="mt-0.5 text-zinc-700">
                        {collection.scheduleNotes}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </section>

              <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
                <h2 className="text-base font-semibold text-zinc-900">
                  Requested Waste Categories
                </h2>
                <div className="mt-4 overflow-x-auto rounded-xl border border-emerald-100">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-emerald-50/60 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                      <tr>
                        <th className="px-4 py-2.5">Category</th>
                        <th className="px-4 py-2.5">Est. Weight</th>
                        <th className="px-4 py-2.5">Actual</th>
                        <th className="px-4 py-2.5 text-right">Final Fee</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {collection.items.map((item, idx) => (
                        <tr key={`${item.categoryId}-${idx}`}>
                          <td className="px-4 py-2.5 font-medium text-zinc-900">
                            {item.categoryName}
                            <span className="block font-mono text-[11px] font-normal text-zinc-500">
                              ${item.pricePerKg.toFixed(2)}/kg
                            </span>
                          </td>
                          <td className="px-4 py-2.5 font-mono text-zinc-700">
                            {item.estimatedWeightKg.toFixed(2)} kg
                          </td>
                          <td className="px-4 py-2.5 font-mono text-emerald-700">
                            {item.actualWeightKg !== undefined
                              ? `${item.actualWeightKg.toFixed(2)} kg`
                              : "—"}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono font-semibold text-zinc-900">
                            {item.finalAmount !== undefined
                              ? `$${item.finalAmount.toFixed(2)}`
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {collection.collectionNotes || collection.proofUrl ? (
                  <div className="mt-4 space-y-2 border-t border-zinc-100 pt-3 text-xs">
                    {collection.collectionNotes ? (
                      <p className="text-zinc-700">
                        <span className="font-semibold text-zinc-900">
                          Collection Notes:
                        </span>{" "}
                        {collection.collectionNotes}
                      </p>
                    ) : null}
                    {collection.proofUrl ? (
                      <p className="text-zinc-700">
                        <span className="font-semibold text-zinc-900">
                          Proof URL:
                        </span>{" "}
                        <a
                          href={collection.proofUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-700 underline"
                        >
                          {collection.proofUrl}
                        </a>
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </section>
            </div>

            {/* Schedule Pickup & Record Collection Forms */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Schedule Pickup */}
              <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
                <h2 className="text-base font-semibold text-zinc-900">
                  Schedule Pickup
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Confirm or update the pickup date and time slot (allowed for
                  APPROVED, ASSIGNED, or SCHEDULED requests).
                </p>

                {!canSchedule ? (
                  <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs text-zinc-600">
                    Scheduling is unavailable when request status is{" "}
                    <span className="font-semibold">{collection.status}</span>.
                  </div>
                ) : (
                  <form
                    onSubmit={handleScheduleSubmit}
                    className="mt-4 space-y-4"
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="sched-date"
                          className="block text-xs font-medium text-zinc-700"
                        >
                          Scheduled Date *
                        </label>
                        <input
                          id="sched-date"
                          type="date"
                          required
                          value={scheduledDate}
                          onChange={(e) => setScheduledDate(e.target.value)}
                          className="h-10 w-full rounded-xl border border-zinc-200 px-3 text-sm outline-none focus:border-emerald-600"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="sched-slot"
                          className="block text-xs font-medium text-zinc-700"
                        >
                          Time Slot *
                        </label>
                        <select
                          id="sched-slot"
                          value={scheduledTimeSlot}
                          onChange={(e) => setScheduledTimeSlot(e.target.value)}
                          className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-emerald-600"
                        >
                          {TIME_SLOTS.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="sched-notes"
                        className="block text-xs font-medium text-zinc-700"
                      >
                        Schedule Notes (Optional)
                      </label>
                      <textarea
                        id="sched-notes"
                        rows={2}
                        value={scheduleNotes}
                        onChange={(e) => setScheduleNotes(e.target.value)}
                        placeholder="Optional route or arrival note"
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isScheduling}
                      className="inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {isScheduling ? "Scheduling..." : "Save Schedule"}
                    </button>
                  </form>
                )}
              </section>

              {/* Record Collection */}
              <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
                <h2 className="text-base font-semibold text-zinc-900">
                  Record Collection
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Enter actual weighed kilograms per category. Final weight and
                  fee are calculated on the backend.
                </p>

                {!canRecord ? (
                  <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs text-zinc-600">
                    {collection.status === "COLLECTED" ||
                    collection.status === "COMPLETED"
                      ? "Collection weights have already been recorded for this request."
                      : `Recording is only available for ASSIGNED or SCHEDULED requests (current: ${collection.status}).`}
                  </div>
                ) : (
                  <form
                    onSubmit={handleRecordSubmit}
                    className="mt-4 space-y-4"
                  >
                    <div className="space-y-3">
                      {collection.items.map((item) => {
                        const catId = String(item.categoryId);
                        return (
                          <div
                            key={catId}
                            className="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50/30 px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-zinc-900">
                                {item.categoryName}
                              </p>
                              <p className="text-xs text-zinc-500">
                                Est: {item.estimatedWeightKg.toFixed(2)} kg
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                required
                                aria-label={`Actual weight in kg for ${item.categoryName}`}
                                value={actualWeights[catId] ?? ""}
                                onChange={(e) =>
                                  setActualWeights((prev) => ({
                                    ...prev,
                                    [catId]: e.target.value,
                                  }))
                                }
                                className="h-9 w-24 rounded-lg border border-zinc-200 bg-white px-2.5 text-right font-mono text-sm outline-none focus:border-emerald-600"
                              />
                              <span className="text-xs text-zinc-500">kg</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="rec-notes"
                        className="block text-xs font-medium text-zinc-700"
                      >
                        Collection Notes (Optional)
                      </label>
                      <textarea
                        id="rec-notes"
                        rows={2}
                        value={collectionNotes}
                        onChange={(e) => setCollectionNotes(e.target.value)}
                        placeholder="Condition of sorted materials or handoff notes"
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="rec-proof"
                        className="block text-xs font-medium text-zinc-700"
                      >
                        Proof Photo URL (Optional)
                      </label>
                      <input
                        id="rec-proof"
                        type="url"
                        value={proofUrl}
                        onChange={(e) => setProofUrl(e.target.value)}
                        placeholder="https://example.com/pickup-proof.jpg"
                        className="h-10 w-full rounded-xl border border-zinc-200 px-3 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isRecording}
                      className="inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {isRecording ? "Recording..." : "Submit Collection"}
                    </button>
                  </form>
                )}
              </section>
            </div>
          </div>
        )}
      </OperatorShell>
    </OperatorGuard>
  );
}
