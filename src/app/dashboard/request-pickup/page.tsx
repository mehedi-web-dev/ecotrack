"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CustomerGuard } from "@/components/dashboard/customer-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { fetchAreas, type ServiceArea } from "@/lib/areas";
import { apiFetch } from "@/lib/auth";
import type { WasteCategory } from "@/lib/categories";
import { useCategories } from "@/lib/use-categories";

interface CategoryItemDraft {
  estimatedWeightKg: string;
  description: string;
  imageUrl: string;
}

interface CreatedCollectionItem {
  categoryId: string;
  categoryName: string;
  pricePerKg: number;
  estimatedWeightKg: number;
  estimatedAmount: number;
}

interface CreatedCollection {
  _id?: string;
  requestNumber: string;
  items: CreatedCollectionItem[];
  totalEstimatedWeightKg: number;
  estimatedFee: number;
  pickupAddress: string;
  serviceArea: string;
  preferredDate: string;
  timeSlot: string;
  status: string;
  paymentStatus: string;
}

const TIME_SLOTS = [
  "08:00 AM - 11:00 AM",
  "11:00 AM - 02:00 PM",
  "02:00 PM - 05:00 PM",
  "05:00 PM - 08:00 PM",
] as const;

const STEPS = [
  { number: 1, title: "Select Categories" },
  { number: 2, title: "Waste Quantity" },
  { number: 3, title: "Pickup Details" },
  { number: 4, title: "Review" },
  { number: 5, title: "Confirmation" },
] as const;

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

async function readErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  try {
    const body = (await response.json()) as {
      error?: string;
      details?: string[];
    };
    if (Array.isArray(body.details) && body.details.length > 0) {
      return body.details.join("; ");
    }
    if (typeof body.error === "string" && body.error.trim()) {
      return body.error;
    }
  } catch {
    // Ignore parse failure
  }
  return fallback;
}

export default function RequestPickupPage() {
  const {
    categories,
    status: categoriesStatus,
    errorMessage: categoriesError,
    retry: retryCategories,
  } = useCategories();

  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [areasStatus, setAreasStatus] = useState<
    "loading" | "success" | "error"
  >("loading");
  const [areasError, setAreasError] = useState("");
  const [areasReloadKey, setAreasReloadKey] = useState(0);

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [itemDrafts, setItemDrafts] = useState<
    Record<string, CategoryItemDraft>
  >({});

  const [pickupAddress, setPickupAddress] = useState("");
  const [selectedAreaId, setSelectedAreaId] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [timeSlot, setTimeSlot] = useState<string>(TIME_SLOTS[0]);
  const [instructions, setInstructions] = useState("");

  const [validationError, setValidationError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdCollection, setCreatedCollection] =
    useState<CreatedCollection | null>(null);

  const retryAreas = useCallback(() => {
    setAreasStatus("loading");
    setAreasError("");
    setAreasReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAreas() {
      try {
        const items = await fetchAreas(controller.signal);
        if (controller.signal.aborted) return;
        setAreas(items);
        setAreasStatus("success");
      } catch (err) {
        if (controller.signal.aborted) return;
        setAreasError(
          err instanceof Error
            ? err.message
            : "Unable to load active service areas."
        );
        setAreasStatus("error");
      }
    }

    loadAreas();

    return () => {
      controller.abort();
    };
  }, [areasReloadKey]);

  const selectedCategories = useMemo(
    () =>
      selectedIds
        .map((id) => categories.find((cat) => cat.id === id))
        .filter((cat): cat is WasteCategory => cat !== undefined),
    [selectedIds, categories]
  );

  const selectedArea = useMemo(
    () => areas.find((area) => area.id === selectedAreaId) ?? null,
    [areas, selectedAreaId]
  );

  const previewTotals = useMemo(() => {
    let totalWeight = 0;
    let estimatedFee = 0;

    for (const category of selectedCategories) {
      const rawWeight = Number(itemDrafts[category.id]?.estimatedWeightKg);
      if (Number.isFinite(rawWeight) && rawWeight > 0) {
        totalWeight += rawWeight;
        if (category.pricePerKg !== undefined) {
          estimatedFee += rawWeight * category.pricePerKg;
        }
      }
    }

    return {
      totalWeight: Number(totalWeight.toFixed(2)),
      estimatedFee: Number(estimatedFee.toFixed(2)),
    };
  }, [selectedCategories, itemDrafts]);

  function toggleCategory(categoryId: string) {
    setValidationError("");
    setSelectedIds((prev) => {
      if (prev.includes(categoryId)) {
        return prev.filter((id) => id !== categoryId);
      }
      return [...prev, categoryId];
    });
    setItemDrafts((prev) => {
      if (prev[categoryId]) return prev;
      return {
        ...prev,
        [categoryId]: {
          estimatedWeightKg: "",
          description: "",
          imageUrl: "",
        },
      };
    });
  }

  function updateItemDraft(
    categoryId: string,
    field: keyof CategoryItemDraft,
    value: string
  ) {
    setValidationError("");
    setItemDrafts((prev) => ({
      ...prev,
      [categoryId]: {
        ...(prev[categoryId] ?? {
          estimatedWeightKg: "",
          description: "",
          imageUrl: "",
        }),
        [field]: value,
      },
    }));
  }

  function handleNextStep() {
    setValidationError("");

    if (step === 1) {
      if (selectedCategories.length === 0) {
        setValidationError("Please select at least one waste category.");
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      for (const category of selectedCategories) {
        const weight = Number(itemDrafts[category.id]?.estimatedWeightKg);
        if (!Number.isFinite(weight) || weight <= 0) {
          setValidationError(
            `Please enter a valid positive weight (kg) for ${category.name}.`
          );
          return;
        }
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      if (!pickupAddress.trim()) {
        setValidationError("Pickup address is required.");
        return;
      }
      if (!selectedArea) {
        setValidationError("Please select an active service area.");
        return;
      }
      if (!preferredDate) {
        setValidationError("Please select a preferred pickup date.");
        return;
      }
      if (!timeSlot) {
        setValidationError("Please select a preferred time slot.");
        return;
      }
      setStep(4);
    }
  }

  async function handleSubmitRequest() {
    if (isSubmitting) return;
    if (selectedCategories.length === 0 || !selectedArea) {
      setValidationError(
        "Missing required category or service area selection."
      );
      return;
    }

    setValidationError("");
    setIsSubmitting(true);

    const itemNotes = selectedCategories
      .map((cat) => {
        const desc = itemDrafts[cat.id]?.description.trim();
        return desc ? `${cat.name}: ${desc}` : "";
      })
      .filter(Boolean);

    const combinedInstructions = [
      instructions.trim(),
      itemNotes.length > 0 ? `Item notes — ${itemNotes.join("; ")}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const payload = {
      items: selectedCategories.map((cat) => ({
        categoryId: cat.id,
        estimatedWeightKg: Number(
          Number(itemDrafts[cat.id]?.estimatedWeightKg).toFixed(2)
        ),
      })),
      pickupAddress: pickupAddress.trim(),
      serviceArea: selectedArea.id,
      preferredDate,
      timeSlot,
      ...(combinedInstructions ? { instructions: combinedInstructions } : {}),
    };

    try {
      const response = await apiFetch("/api/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        setValidationError(
          await readErrorMessage(
            response,
            "Unable to submit collection request."
          )
        );
        setIsSubmitting(false);
        return;
      }

      const data = (await response.json()) as {
        collection?: CreatedCollection;
      };

      if (!data.collection) {
        setValidationError("Unexpected response from collection service.");
        setIsSubmitting(false);
        return;
      }

      setCreatedCollection(data.collection);
      setStep(5);
    } catch {
      setValidationError(
        "Network error while submitting your pickup request."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleResetWizard() {
    setStep(1);
    setSelectedIds([]);
    setItemDrafts({});
    setPickupAddress("");
    setSelectedAreaId("");
    setPreferredDate("");
    setTimeSlot(TIME_SLOTS[0]);
    setInstructions("");
    setValidationError("");
    setCreatedCollection(null);
  }

  return (
    <CustomerGuard>
      <DashboardShell
        title="Request Waste Pickup"
        subtitle="Select waste streams, estimate quantities, and schedule an operator collection."
      >
        {/* Stepper */}
        <nav aria-label="Pickup request steps" className="mb-8">
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {STEPS.map((item) => {
              const isCurrent = step === item.number;
              const isCompleted = step > item.number;
              return (
                <li
                  key={item.number}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                    isCurrent
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : isCompleted
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-zinc-200 bg-white text-zinc-500"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      isCurrent
                        ? "bg-white text-emerald-700"
                        : isCompleted
                          ? "bg-emerald-600 text-white"
                          : "bg-zinc-100 text-zinc-600"
                    }`}
                  >
                    {isCompleted ? "✓" : item.number}
                  </span>
                  <span className="truncate">{item.title}</span>
                </li>
              );
            })}
          </ol>
        </nav>

        {validationError ? (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {validationError}
          </div>
        ) : null}

        {/* Step 1: Select Waste Categories */}
        {step === 1 ? (
          <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="text-lg font-semibold text-zinc-900">
              Step 1: Select Waste Categories
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Choose one or more active waste categories for this pickup.
            </p>

            <div className="mt-6">
              {categoriesStatus === "loading" ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-32 animate-pulse rounded-2xl bg-emerald-50/60"
                    />
                  ))}
                </div>
              ) : categoriesStatus === "error" ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-center"
                >
                  <p className="text-sm font-semibold text-zinc-900">
                    Unable to load active categories
                  </p>
                  <p className="mt-1 text-xs text-zinc-600">
                    {categoriesError}
                  </p>
                  <button
                    type="button"
                    onClick={retryCategories}
                    className="mt-4 inline-flex h-9 items-center rounded-full bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Retry
                  </button>
                </div>
              ) : categories.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/30 p-8 text-center">
                  <p className="text-sm font-semibold text-zinc-900">
                    No active waste categories available
                  </p>
                  <p className="mt-1 text-xs text-zinc-600">
                    Please check back later when waste categories are published.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {categories.map((category) => {
                    const isSelected = selectedIds.includes(category.id);
                    return (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => toggleCategory(category.id)}
                        aria-pressed={isSelected}
                        className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-all ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-600/20"
                            : "border-zinc-200 bg-white hover:border-emerald-300"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-base font-semibold text-zinc-900">
                              {category.name}
                            </span>
                            <span
                              className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${
                                isSelected
                                  ? "bg-emerald-600 text-white"
                                  : "border border-zinc-300 bg-white"
                              }`}
                            >
                              {isSelected ? "✓" : ""}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                            {category.description}
                          </p>
                        </div>

                        {category.pricePerKg !== undefined ? (
                          <p className="mt-4 font-mono text-xs font-semibold text-emerald-700">
                            ${category.pricePerKg.toFixed(2)} / kg
                          </p>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-8 flex justify-end border-t border-zinc-100 pt-5">
              <button
                type="button"
                onClick={handleNextStep}
                disabled={categoriesStatus !== "success" || categories.length === 0}
                className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-7 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Continue ({selectedCategories.length} selected)
              </button>
            </div>
          </section>
        ) : null}

        {/* Step 2: Estimated Waste Quantity */}
        {step === 2 ? (
          <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="text-lg font-semibold text-zinc-900">
              Step 2: Estimated Waste Quantity
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Enter estimated weight in kilograms for each selected category.
            </p>

            <div className="mt-6 space-y-5">
              {selectedCategories.map((category) => {
                const draft = itemDrafts[category.id] ?? {
                  estimatedWeightKg: "",
                  description: "",
                  imageUrl: "",
                };

                return (
                  <div
                    key={category.id}
                    className="rounded-2xl border border-emerald-100 bg-emerald-50/20 p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-zinc-900">
                        {category.name}
                      </h3>
                      {category.pricePerKg !== undefined ? (
                        <span className="font-mono text-xs font-semibold text-emerald-700">
                          ${category.pricePerKg.toFixed(2)} / kg
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label
                          htmlFor={`weight-${category.id}`}
                          className="block text-xs font-medium text-zinc-700"
                        >
                          Estimated Weight (kg) *
                        </label>
                        <input
                          id={`weight-${category.id}`}
                          type="number"
                          min="0.1"
                          step="0.1"
                          required
                          value={draft.estimatedWeightKg}
                          onChange={(e) =>
                            updateItemDraft(
                              category.id,
                              "estimatedWeightKg",
                              e.target.value
                            )
                          }
                          placeholder="e.g. 5.5"
                          className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm outline-none focus:border-emerald-600"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor={`image-${category.id}`}
                          className="block text-xs font-medium text-zinc-700"
                        >
                          Optional Waste Image URL
                        </label>
                        <input
                          id={`image-${category.id}`}
                          type="url"
                          value={draft.imageUrl}
                          onChange={(e) =>
                            updateItemDraft(
                              category.id,
                              "imageUrl",
                              e.target.value
                            )
                          }
                          placeholder="https://example.com/waste-photo.jpg"
                          className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm outline-none focus:border-emerald-600"
                        />
                      </div>
                    </div>

                    <div className="mt-4 space-y-1.5">
                      <label
                        htmlFor={`desc-${category.id}`}
                        className="block text-xs font-medium text-zinc-700"
                      >
                        Optional Description
                      </label>
                      <input
                        id={`desc-${category.id}`}
                        type="text"
                        value={draft.description}
                        onChange={(e) =>
                          updateItemDraft(
                            category.id,
                            "description",
                            e.target.value
                          )
                        }
                        placeholder="e.g. 2 bags of rinsed PET bottles"
                        className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex justify-between border-t border-zinc-100 pt-5">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex h-11 items-center justify-center rounded-full border border-zinc-200 px-6 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleNextStep}
                className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-7 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                Continue
              </button>
            </div>
          </section>
        ) : null}

        {/* Step 3: Pickup Information */}
        {step === 3 ? (
          <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="text-lg font-semibold text-zinc-900">
              Step 3: Pickup Information
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Provide your pickup address, active service area, and preferred
              schedule.
            </p>

            <div className="mt-6 space-y-5">
              <div className="space-y-1.5">
                <label
                  htmlFor="pickup-address"
                  className="block text-sm font-medium text-zinc-800"
                >
                  Pickup Address *
                </label>
                <input
                  id="pickup-address"
                  type="text"
                  required
                  value={pickupAddress}
                  onChange={(e) => {
                    setValidationError("");
                    setPickupAddress(e.target.value);
                  }}
                  placeholder="House 12, Road 4, Block B"
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="service-area"
                  className="block text-sm font-medium text-zinc-800"
                >
                  Active Service Area *
                </label>
                {areasStatus === "loading" ? (
                  <div className="h-11 w-full animate-pulse rounded-xl bg-emerald-50" />
                ) : areasStatus === "error" ? (
                  <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-zinc-700">
                    <span>{areasError || "Unable to load service areas."}</span>
                    <button
                      type="button"
                      onClick={retryAreas}
                      className="font-semibold text-emerald-700 underline"
                    >
                      Retry
                    </button>
                  </div>
                ) : areas.length === 0 ? (
                  <p className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs text-zinc-600">
                    No active service areas are currently available.
                  </p>
                ) : (
                  <select
                    id="service-area"
                    value={selectedAreaId}
                    onChange={(e) => {
                      setValidationError("");
                      setSelectedAreaId(e.target.value);
                    }}
                    className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm outline-none focus:border-emerald-600"
                  >
                    <option value="">Select a service area</option>
                    {areas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.name}
                        {area.city ? ` — ${area.city}` : ""}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="preferred-date"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Preferred Pickup Date *
                  </label>
                  <input
                    id="preferred-date"
                    type="date"
                    min={getTodayDateString()}
                    required
                    value={preferredDate}
                    onChange={(e) => {
                      setValidationError("");
                      setPreferredDate(e.target.value);
                    }}
                    className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="time-slot"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Preferred Time Slot *
                  </label>
                  <select
                    id="time-slot"
                    value={timeSlot}
                    onChange={(e) => {
                      setValidationError("");
                      setTimeSlot(e.target.value);
                    }}
                    className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm outline-none focus:border-emerald-600"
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
                  htmlFor="pickup-instructions"
                  className="block text-sm font-medium text-zinc-800"
                >
                  Additional Instructions (Optional)
                </label>
                <textarea
                  id="pickup-instructions"
                  rows={3}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Gate code, landmark, or sorting notes for the operator"
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="mt-8 flex justify-between border-t border-zinc-100 pt-5">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex h-11 items-center justify-center rounded-full border border-zinc-200 px-6 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleNextStep}
                disabled={areasStatus !== "success" || areas.length === 0}
                className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-7 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Review Request
              </button>
            </div>
          </section>
        ) : null}

        {/* Step 4: Review Request */}
        {step === 4 ? (
          <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="text-lg font-semibold text-zinc-900">
              Step 4: Review Your Pickup Request
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Confirm your waste streams and schedule. Final pricing is
              calculated and verified by the backend on submission.
            </p>

            <div className="mt-6 space-y-6">
              {/* Items Table */}
              <div className="overflow-hidden rounded-2xl border border-emerald-100">
                <table className="w-full text-left text-sm">
                  <thead className="bg-emerald-50/70 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                    <tr>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Est. Weight</th>
                      <th className="px-4 py-3">Unit Price</th>
                      <th className="px-4 py-3 text-right">Est. Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {selectedCategories.map((category) => {
                      const weight = Number(
                        itemDrafts[category.id]?.estimatedWeightKg || 0
                      );
                      const unitPrice = category.pricePerKg ?? 0;
                      const subtotal = weight * unitPrice;

                      return (
                        <tr key={category.id}>
                          <td className="px-4 py-3 font-medium text-zinc-900">
                            {category.name}
                          </td>
                          <td className="px-4 py-3 font-mono text-zinc-700">
                            {weight.toFixed(2)} kg
                          </td>
                          <td className="px-4 py-3 font-mono text-zinc-700">
                            ${unitPrice.toFixed(2)}/kg
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold text-zinc-900">
                            ${subtotal.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-emerald-50/40 font-semibold text-zinc-900">
                    <tr>
                      <td className="px-4 py-3">Estimated Totals</td>
                      <td className="px-4 py-3 font-mono">
                        {previewTotals.totalWeight.toFixed(2)} kg
                      </td>
                      <td className="px-4 py-3 text-xs font-normal text-zinc-500">
                        Confirmed by server
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-emerald-700">
                        ${previewTotals.estimatedFee.toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Pickup Summary */}
              <dl className="grid gap-4 rounded-2xl border border-zinc-100 bg-zinc-50/60 p-5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-zinc-500">
                    Pickup Address
                  </dt>
                  <dd className="mt-1 font-medium text-zinc-900">
                    {pickupAddress}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-zinc-500">
                    Service Area
                  </dt>
                  <dd className="mt-1 font-medium text-zinc-900">
                    {selectedArea?.name}
                    {selectedArea?.city ? ` (${selectedArea.city})` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-zinc-500">
                    Preferred Date
                  </dt>
                  <dd className="mt-1 font-medium text-zinc-900">
                    {preferredDate}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-zinc-500">
                    Preferred Time Slot
                  </dt>
                  <dd className="mt-1 font-medium text-zinc-900">{timeSlot}</dd>
                </div>
                {instructions.trim() ? (
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium text-zinc-500">
                      Additional Instructions
                    </dt>
                    <dd className="mt-1 text-zinc-700">{instructions}</dd>
                  </div>
                ) : null}
              </dl>
            </div>

            <div className="mt-8 flex justify-between border-t border-zinc-100 pt-5">
              <button
                type="button"
                onClick={() => setStep(3)}
                disabled={isSubmitting}
                className="inline-flex h-11 items-center justify-center rounded-full border border-zinc-200 px-6 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleSubmitRequest}
                disabled={isSubmitting}
                className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-7 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
              >
                {isSubmitting ? "Submitting..." : "Submit Pickup Request"}
              </button>
            </div>
          </section>
        ) : null}

        {/* Step 5: Confirmation */}
        {step === 5 && createdCollection ? (
          <section className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-xs sm:p-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-700">
              ✓
            </div>
            <h2 className="mt-4 text-2xl font-bold text-zinc-900">
              Pickup Request Submitted
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Your collection request has been created and pricing has been
              calculated by the EcoTrack backend.
            </p>

            <div className="mx-auto mt-6 max-w-md rounded-2xl border border-emerald-100 bg-emerald-50/50 p-5 text-left text-sm">
              <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
                <span className="text-xs font-medium text-zinc-500">
                  Request Number
                </span>
                <span className="font-mono text-base font-bold text-emerald-800">
                  {createdCollection.requestNumber}
                </span>
              </div>
              <div className="mt-3 space-y-2">
                <div className="flex justify-between">
                  <span className="text-zinc-600">Status</span>
                  <span className="font-semibold text-zinc-900">
                    {createdCollection.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-600">Service Area</span>
                  <span className="font-medium text-zinc-900">
                    {createdCollection.serviceArea}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-600">Total Est. Weight</span>
                  <span className="font-mono font-medium text-zinc-900">
                    {createdCollection.totalEstimatedWeightKg.toFixed(2)} kg
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-600">Estimated Collection Fee</span>
                  <span className="font-mono font-bold text-emerald-700">
                    ${createdCollection.estimatedFee.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              {createdCollection._id ? (
                <Link
                  href={`/dashboard/requests/${createdCollection._id}`}
                  className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-7 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  View Request Details
                </Link>
              ) : (
                <Link
                  href="/dashboard/requests"
                  className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-7 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  View My Requests
                </Link>
              )}
              <button
                type="button"
                onClick={handleResetWizard}
                className="inline-flex h-11 items-center justify-center rounded-full border border-emerald-200 bg-white px-7 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
              >
                Request Another Pickup
              </button>
            </div>
          </section>
        ) : null}
      </DashboardShell>
    </CustomerGuard>
  );
}
