"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminShell } from "@/components/admin/admin-shell";
import { apiFetch } from "@/lib/auth";
import { useAdminOperators } from "@/lib/use-admin-operators";
import {
  ADMIN_ASSIGNABLE_STATUSES,
  ADMIN_REJECTABLE_STATUSES,
  formatDate,
  getPaymentBadgeClasses,
  getStatusBadgeClasses,
  readApiError,
  type CollectionRecord,
} from "@/lib/collections";

export default function AdminCollectionDetailsPage() {
  const params = useParams<{ id: string }>();
  const requestId = params?.id;

  const [collection, setCollection] = useState<CollectionRecord | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [operatorSearch, setOperatorSearch] = useState("");
  const [selectedOperatorId, setSelectedOperatorId] = useState("");
  const [isMutating, setIsMutating] = useState(false);

  const {
    operators,
    status: operatorsStatus,
    errorMessage: operatorsError,
    retry: retryOperators,
  } = useAdminOperators();

  const activeOperators = useMemo(
    () => operators.filter((op) => op.isActive !== false),
    [operators]
  );

  const filteredOperators = useMemo(() => {
    const query = operatorSearch.trim().toLowerCase();
    if (!query) return activeOperators;
    return activeOperators.filter(
      (op) =>
        (op.name && op.name.toLowerCase().includes(query)) ||
        op.email.toLowerCase().includes(query)
    );
  }, [activeOperators, operatorSearch]);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const refreshDetails = useCallback(() => {
    setLoadState("loading");
    setErrorMessage("");
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!requestId) return;
    let active = true;

    async function loadDetails() {
      try {
        const response = await apiFetch(`/api/admin/collections/${requestId}`);
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `Failed to load collection request (status ${response.status})`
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
        setSelectedOperatorId(
          data.collection.assignedOperator?.id ||
            data.collection.assignedOperatorId ||
            ""
        );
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
  }, [requestId, reloadKey]);

  async function handleApprove() {
    if (!requestId || !collection || isMutating) return;
    if (collection.status !== "REQUESTED") return;

    setIsMutating(true);
    setFeedback(null);

    try {
      const response = await apiFetch(
        `/api/admin/collections/${requestId}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "APPROVED" }),
        }
      );

      if (!response.ok) {
        setFeedback({
          type: "error",
          message: await readApiError(
            response,
            "Unable to approve collection request."
          ),
        });
        setIsMutating(false);
        return;
      }

      setFeedback({
        type: "success",
        message: "Collection request approved.",
      });
      refreshDetails();
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while approving request.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  async function handleRejectSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!requestId || !collection || isMutating) return;
    if (!ADMIN_REJECTABLE_STATUSES.has(collection.status)) return;

    const trimmedReason = rejectionReason.trim();
    if (!trimmedReason) {
      setFeedback({
        type: "error",
        message: "A rejection reason is required before rejecting a request.",
      });
      return;
    }

    setIsMutating(true);
    setFeedback(null);

    try {
      const response = await apiFetch(
        `/api/admin/collections/${requestId}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "REJECTED",
            rejectionReason: trimmedReason,
          }),
        }
      );

      if (!response.ok) {
        setFeedback({
          type: "error",
          message: await readApiError(
            response,
            "Unable to reject collection request."
          ),
        });
        setIsMutating(false);
        return;
      }

      setShowRejectForm(false);
      setRejectionReason("");
      setFeedback({
        type: "success",
        message: "Collection request rejected.",
      });
      refreshDetails();
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while rejecting request.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  async function handleAssignSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!requestId || !collection || isMutating) return;
    if (!ADMIN_ASSIGNABLE_STATUSES.has(collection.status)) return;

    const trimmedOperatorId = selectedOperatorId.trim();
    if (!trimmedOperatorId) {
      setFeedback({
        type: "error",
        message: "Please select an operator before assigning.",
      });
      return;
    }

    setIsMutating(true);
    setFeedback(null);

    try {
      const response = await apiFetch(
        `/api/admin/collections/${requestId}/assign`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ operatorId: trimmedOperatorId }),
        }
      );

      if (!response.ok) {
        setFeedback({
          type: "error",
          message: await readApiError(
            response,
            "Unable to assign operator to this request."
          ),
        });
        setIsMutating(false);
        return;
      }

      setFeedback({
        type: "success",
        message: "Operator assigned successfully.",
      });
      refreshDetails();
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while assigning operator.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  const canApprove = Boolean(collection && collection.status === "REQUESTED");
  const canReject = Boolean(
    collection && ADMIN_REJECTABLE_STATUSES.has(collection.status)
  );
  const canAssign = Boolean(
    collection && ADMIN_ASSIGNABLE_STATUSES.has(collection.status)
  );

  return (
    <AdminGuard>
      <AdminShell
        title={
          collection
            ? `Collection ${collection.requestNumber}`
            : "Collection Request Details"
        }
        subtitle="Inspect full request details, approve or reject, and assign field operators."
      >
        <div className="mb-6">
          <Link
            href="/admin/collections"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline"
          >
            &larr; Back to Collection Requests
          </Link>
        </div>

        {feedback ? (
          <div
            role="alert"
            className={`mb-6 rounded-2xl border px-4 py-3 text-sm ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {feedback.message}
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
              Unable to load collection request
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
            {/* Status & Quick Actions Header */}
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
                <button
                  type="button"
                  disabled={!canApprove || isMutating}
                  onClick={handleApprove}
                  className="inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Approve Request
                </button>
                <button
                  type="button"
                  disabled={!canReject || isMutating}
                  onClick={() => setShowRejectForm((prev) => !prev)}
                  className="inline-flex h-10 items-center justify-center rounded-full border border-red-200 bg-white px-5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Reject Request
                </button>
              </div>
            </section>

            {/* Rejection Form (Required Reason) */}
            {showRejectForm && canReject ? (
              <section className="rounded-2xl border border-red-200 bg-red-50/40 p-6">
                <h2 className="text-base font-semibold text-zinc-900">
                  Reject Collection Request
                </h2>
                <p className="mt-1 text-xs text-zinc-600">
                  A rejection reason is required and will be recorded on this
                  request.
                </p>
                <form onSubmit={handleRejectSubmit} className="mt-4 space-y-3">
                  <textarea
                    required
                    rows={3}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Enter reason for rejecting this request..."
                    className="w-full rounded-xl border border-red-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-red-500"
                  />
                  <div className="flex justify-end gap-2.5">
                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() => setShowRejectForm(false)}
                      className="inline-flex h-9 items-center rounded-full border border-zinc-200 bg-white px-4 text-xs font-medium text-zinc-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isMutating}
                      className="inline-flex h-9 items-center rounded-full bg-red-600 px-5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      {isMutating ? "Rejecting..." : "Confirm Rejection"}
                    </button>
                  </div>
                </form>
              </section>
            ) : null}

            {/* Customer, Pickup & Operator Info + Assign Operator */}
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
                        collection.customerId}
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
                  <div>
                    <dt className="text-xs font-medium text-zinc-500">
                      Assigned Operator
                    </dt>
                    <dd className="mt-0.5 font-medium text-zinc-900">
                      {collection.assignedOperator
                        ? `${collection.assignedOperator.name || collection.assignedOperator.email} (${collection.assignedOperator.id})`
                        : collection.assignedOperatorId || "Unassigned"}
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
                  {collection.rejectionReason ? (
                    <div>
                      <dt className="text-xs font-medium text-red-600">
                        Rejection Reason
                      </dt>
                      <dd className="mt-0.5 text-red-700">
                        {collection.rejectionReason}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </section>

              {/* Operator Assignment */}
              <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
                <h2 className="text-base font-semibold text-zinc-900">
                  Assign / Reassign Operator
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Operators can be assigned when status is APPROVED, ASSIGNED,
                  or SCHEDULED.
                </p>

                {!canAssign ? (
                  <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs text-zinc-600">
                    Operator assignment is disabled while request status is{" "}
                    <span className="font-semibold">{collection.status}</span>.
                  </div>
                ) : operatorsStatus === "loading" ? (
                  <div className="mt-4 space-y-3">
                    <div className="h-10 animate-pulse rounded-xl bg-emerald-50" />
                    <div className="h-10 animate-pulse rounded-xl bg-emerald-50" />
                  </div>
                ) : operatorsStatus === "error" ? (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-zinc-700"
                  >
                    <p className="font-semibold text-zinc-900">
                      Unable to load operators
                    </p>
                    <p className="mt-1">{operatorsError}</p>
                    <button
                      type="button"
                      onClick={retryOperators}
                      className="mt-3 inline-flex h-8 items-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Retry
                    </button>
                  </div>
                ) : activeOperators.length === 0 ? (
                  <div className="mt-4 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/30 p-4 text-xs text-zinc-600">
                    No active operator accounts are available to assign yet.
                  </div>
                ) : (
                  <form onSubmit={handleAssignSubmit} className="mt-4 space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="assign-operator-search"
                        className="block text-xs font-medium text-zinc-700"
                      >
                        Search Operators
                      </label>
                      <input
                        id="assign-operator-search"
                        type="search"
                        value={operatorSearch}
                        onChange={(e) => setOperatorSearch(e.target.value)}
                        placeholder="Filter by operator name or email"
                        className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="assign-operator-select"
                        className="block text-xs font-medium text-zinc-700"
                      >
                        Select Operator *
                      </label>
                      <select
                        id="assign-operator-select"
                        required
                        value={selectedOperatorId}
                        onChange={(e) => setSelectedOperatorId(e.target.value)}
                        className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-emerald-600"
                      >
                        <option value="">Select an operator</option>
                        {filteredOperators.map((op) => (
                          <option key={op.id} value={op.id}>
                            {op.name ? `${op.name} (${op.email})` : op.email}
                          </option>
                        ))}
                      </select>
                      {operatorSearch.trim() && filteredOperators.length === 0 ? (
                        <p className="text-[11px] text-amber-700">
                          No operators match &ldquo;{operatorSearch.trim()}
                          &rdquo;.
                        </p>
                      ) : null}
                    </div>

                    <button
                      type="submit"
                      disabled={isMutating || !selectedOperatorId}
                      className="inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isMutating
                        ? "Assigning..."
                        : collection.assignedOperatorId
                          ? "Reassign Operator"
                          : "Assign Operator"}
                    </button>
                  </form>
                )}
              </section>
            </div>

            {/* Categories, Weights & Fees */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-base font-semibold text-zinc-900">
                  Waste Categories, Weights &amp; Fees
                </h2>
                <div className="flex flex-wrap gap-4 text-sm">
                  <span>
                    Est. Fee:{" "}
                    <strong className="font-mono text-zinc-900">
                      ${collection.estimatedFee.toFixed(2)}
                    </strong>
                  </span>
                  {collection.finalFee !== undefined ? (
                    <span>
                      Final Fee:{" "}
                      <strong className="font-mono text-emerald-700">
                        ${collection.finalFee.toFixed(2)}
                      </strong>
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="mt-4 overflow-x-auto rounded-xl border border-emerald-100">
                <table className="w-full min-w-[540px] text-left text-sm">
                  <thead className="bg-emerald-50/60 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                    <tr>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Unit Price</th>
                      <th className="px-4 py-3">Est. Weight</th>
                      <th className="px-4 py-3">Actual Weight</th>
                      <th className="px-4 py-3 text-right">Amount</th>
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
                        <td className="px-4 py-3 font-mono text-emerald-700">
                          {item.actualWeightKg !== undefined
                            ? `${item.actualWeightKg.toFixed(2)} kg`
                            : "—"}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-zinc-900">
                          $
                          {(item.finalAmount !== undefined
                            ? item.finalAmount
                            : item.estimatedAmount
                          ).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </AdminShell>
    </AdminGuard>
  );
}
