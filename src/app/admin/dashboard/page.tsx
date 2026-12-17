"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminShell } from "@/components/admin/admin-shell";
import { apiFetch } from "@/lib/auth";
import { useSession } from "@/lib/auth-client";

interface ProtectedAdminResponse {
  message?: string;
  user?: {
    id?: string;
    role?: string;
  };
}

const ADMIN_SUMMARY_CARDS = [
  { label: "Total Customers", helper: "Registered customer accounts" },
  { label: "Total Operators", helper: "Active field operators" },
  { label: "Total Collection Requests", helper: "All platform requests" },
  { label: "Pending Requests", helper: "Awaiting operator assignment" },
  { label: "Scheduled Pickups", helper: "Confirmed upcoming pickups" },
  { label: "Completed Requests", helper: "Finished & verified pickups" },
  { label: "Total Waste Collected", helper: "Measured in kg" },
  { label: "Total Recycled Waste", helper: "Verified recovered weight" },
  { label: "Total Revenue", helper: "Completed platform settlements" },
] as const;

export default function AdminDashboardPage() {
  const { data: session } = useSession();

  const [apiStatus, setApiStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [apiError, setApiError] = useState("");
  const [verifiedAdminId, setVerifiedAdminId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => {
    setApiStatus("loading");
    setApiError("");
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function verifyAdminAccess() {
      try {
        const response = await apiFetch("/api/protected/admin");
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            `Backend admin check returned status ${response.status}`
          );
        }

        const data = (await response.json()) as ProtectedAdminResponse;
        if (!active) return;

        setVerifiedAdminId(data.user?.id ?? session?.user?.id ?? null);
        setApiStatus("ready");
      } catch (err) {
        if (!active) return;
        setApiError(
          err instanceof Error
            ? err.message
            : "Unable to verify authenticated admin API access."
        );
        setApiStatus("error");
      }
    }

    verifyAdminAccess();

    return () => {
      active = false;
    };
  }, [reloadKey, session?.user?.id]);

  return (
    <AdminGuard>
      <AdminShell
        title="Admin Dashboard"
        subtitle="Monitor platform operations, waste metrics, and category configuration."
      >
        {/* Backend Verification Banner */}
        {apiStatus === "loading" ? (
          <div className="mb-8 flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-4 text-sm text-zinc-600 shadow-xs">
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
              aria-hidden="true"
            />
            <span>Verifying authenticated administrator session...</span>
          </div>
        ) : apiStatus === "error" ? (
          <div
            role="alert"
            className="mb-8 flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 sm:flex-row sm:items-center"
          >
            <div>
              <p className="text-sm font-semibold text-zinc-900">
                Admin API verification unavailable
              </p>
              <p className="mt-1 text-xs text-zinc-600">
                {apiError ||
                  "Could not reach /api/protected/admin with your JWT session."}
              </p>
            </div>
            <button
              type="button"
              onClick={retry}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Retry Connection
            </button>
          </div>
        ) : (
          <div className="mb-8 flex flex-col justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-3.5 text-sm sm:flex-row sm:items-center">
            <p className="font-medium text-emerald-900">
              Authenticated admin JWT session verified with Express backend.
            </p>
            {verifiedAdminId ? (
              <span className="font-mono text-xs text-emerald-700">
                ID: {verifiedAdminId}
              </span>
            ) : null}
          </div>
        )}

        {/* 9 Overview Summary Cards */}
        <section aria-labelledby="admin-summary-heading">
          <h2 id="admin-summary-heading" className="sr-only">
            Platform summary metrics
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ADMIN_SUMMARY_CARDS.map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  {card.label}
                </p>
                {apiStatus === "loading" ? (
                  <div className="mt-3 h-8 w-20 animate-pulse rounded bg-emerald-50" />
                ) : (
                  <p className="mt-2 font-mono text-2xl font-bold text-zinc-900">
                    —
                  </p>
                )}
                <p className="mt-1 text-xs text-zinc-500">{card.helper}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Backend Notice & Category Management Shortcut */}
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs lg:col-span-2">
            <h2 className="text-base font-semibold text-zinc-900">
              Platform Statistics Status
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              Live admin analytics endpoints (user counts, collection request
              totals, collected/recycled weights, and revenue) are not yet
              implemented on the backend server. Once those endpoints are added,
              these overview cards will display live metrics automatically.
            </p>
          </section>

          <section className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6 shadow-xs">
            <div>
              <h2 className="text-base font-semibold text-zinc-900">
                Waste Categories
              </h2>
              <p className="mt-1.5 text-sm text-zinc-600">
                Create, update, activate, deactivate, or delete waste categories
                used across the platform.
              </p>
            </div>
            <Link
              href="/admin/categories"
              className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Manage Categories
            </Link>
          </section>
        </div>
      </AdminShell>
    </AdminGuard>
  );
}
