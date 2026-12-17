"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { env } from "@/lib/env";

interface RawCategory {
  _id?: unknown;
  id?: unknown;
  name?: unknown;
  title?: unknown;
  description?: unknown;
  unit?: unknown;
  pointsPerUnit?: unknown;
  ratePerUnit?: unknown;
  pricePerKg?: unknown;
}

interface WasteCategory {
  id: string;
  name: string;
  description: string;
  unit?: string;
  pointsPerUnit?: number;
  ratePerUnit?: number;
}

function normalizeCategories(payload: unknown): WasteCategory[] {
  const rawList = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object"
      ? ((payload as { categories?: unknown; data?: unknown }).categories ??
        (payload as { data?: unknown }).data)
      : null;

  if (!Array.isArray(rawList)) {
    return [];
  }

  return rawList
    .map((item, index): WasteCategory | null => {
      if (!item || typeof item !== "object") return null;
      const record = item as RawCategory;
      const name =
        typeof record.name === "string"
          ? record.name.trim()
          : typeof record.title === "string"
            ? record.title.trim()
            : "";
      if (!name) return null;

      const id =
        typeof record.id === "string"
          ? record.id
          : typeof record._id === "string"
            ? record._id
            : `${name}-${index}`;

      const description =
        typeof record.description === "string" && record.description.trim()
          ? record.description.trim()
          : "Verified collection and responsible recycling stream.";

      const unit =
        typeof record.unit === "string" && record.unit.trim()
          ? record.unit.trim()
          : undefined;

      const pointsPerUnit =
        typeof record.pointsPerUnit === "number"
          ? record.pointsPerUnit
          : undefined;

      const ratePerUnit =
        typeof record.ratePerUnit === "number"
          ? record.ratePerUnit
          : typeof record.pricePerKg === "number"
            ? record.pricePerKg
            : undefined;

      return { id, name, description, unit, pointsPerUnit, ratePerUnit };
    })
    .filter((cat): cat is WasteCategory => cat !== null);
}

export function CategoriesSection() {
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const retryFetch = useCallback(() => {
    setStatus("loading");
    setErrorMessage("");
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const response = await fetch(`${env.apiUrl}/api/categories`, {
          method: "GET",
          credentials: "include",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(
            `Categories service returned status ${response.status}`
          );
        }

        const payload: unknown = await response.json();
        if (controller.signal.aborted) return;

        setCategories(normalizeCategories(payload));
        setStatus("success");
      } catch (err) {
        if (controller.signal.aborted) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load waste categories right now."
        );
        setStatus("error");
      }
    }

    loadCategories();

    return () => {
      controller.abort();
    };
  }, [reloadKey]);

  return (
    <section
      id="categories"
      className="border-t border-emerald-100 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Waste Streams
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            Supported Waste Categories
          </h2>
          <p className="mt-3 text-base text-zinc-600 sm:text-lg">
            Live waste categories synced directly with our collection platform
            so you always know what can be scheduled for pickup.
          </p>
        </div>

        <div className="mt-12">
          {status === "loading" ? (
            <div
              aria-label="Loading waste categories"
              className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            >
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="animate-pulse rounded-2xl border border-emerald-100 bg-emerald-50/30 p-6"
                >
                  <div className="h-10 w-10 rounded-xl bg-emerald-100" />
                  <div className="mt-5 h-5 w-2/3 rounded bg-zinc-200" />
                  <div className="mt-3 h-4 w-full rounded bg-zinc-100" />
                  <div className="mt-2 h-4 w-4/5 rounded bg-zinc-100" />
                </div>
              ))}
            </div>
          ) : status === "error" ? (
            <div
              role="alert"
              className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50/60 p-8 text-center"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <svg
                  className="h-6 w-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                  />
                </svg>
              </div>
              <h3 className="mt-4 text-lg font-semibold text-zinc-900">
                Live categories are currently unavailable
              </h3>
              <p className="mt-2 text-sm text-zinc-600">
                We couldn&apos;t reach the category catalog right now. Please
                ensure the backend service is running and try again.
              </p>
              {errorMessage ? (
                <p className="mt-1 font-mono text-xs text-zinc-500">
                  {errorMessage}
                </p>
              ) : null}
              <button
                type="button"
                onClick={retryFetch}
                className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
              >
                Try Again
              </button>
            </div>
          ) : categories.length === 0 ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-emerald-100 bg-emerald-50/40 p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <svg
                  className="h-6 w-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10"
                  />
                </svg>
              </div>
              <h3 className="mt-4 text-lg font-semibold text-zinc-900">
                No waste categories published yet
              </h3>
              <p className="mt-2 text-sm text-zinc-600">
                Our team is configuring active collection streams. Create an
                account to stay notified when pickups open in your area.
              </p>
              <Link
                href="/register"
                className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
              >
                Get Notified
              </Link>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => (
                <article
                  key={category.id}
                  className="group flex flex-col justify-between rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                        <svg
                          className="h-5 w-5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M7 19H4.815a1.83 1.83 0 0 1-1.57-.881 1.785 1.785 0 0 1-.004-1.784L7.196 9.5" />
                          <path d="M11 19h8.203a1.83 1.83 0 0 0 1.556-.89 1.784 1.784 0 0 0 0-1.775l-1.226-2.12" />
                          <path d="m14 16-3 3 3 3" />
                          <path d="M8.293 13.596 7.196 9.5 3.1 10.598" />
                          <path d="m9.344 5.811 1.093-1.892A1.83 1.83 0 0 1 11.985 3a1.784 1.784 0 0 1 1.546.888l3.943 6.843" />
                          <path d="m13.378 9.633 4.096 1.098 1.097-4.096" />
                        </svg>
                      </span>

                      {category.unit || category.pointsPerUnit !== undefined ? (
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                          {category.pointsPerUnit !== undefined
                            ? `${category.pointsPerUnit} pts${category.unit ? ` / ${category.unit}` : ""}`
                            : `Per ${category.unit}`}
                        </span>
                      ) : null}
                    </div>

                    <h3 className="mt-5 text-lg font-semibold text-zinc-900">
                      {category.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                      {category.description}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-zinc-100 pt-4">
                    <Link
                      href="/register"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 transition-colors hover:text-emerald-800"
                    >
                      Schedule pickup
                      <span aria-hidden="true">&rarr;</span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
