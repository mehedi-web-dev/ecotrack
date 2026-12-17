"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { OperatorGuard } from "@/components/operator/operator-guard";
import { OperatorShell } from "@/components/operator/operator-shell";
import { apiFetch } from "@/lib/auth";
import { useSession } from "@/lib/auth-client";

interface ProtectedOperatorResponse {
  message?: string;
  user?: {
    id?: string;
    role?: string;
  };
}

const OPERATOR_SUMMARY_CARDS = [
  { label: "Total Assigned Requests", helper: "All pickups assigned to you" },
  { label: "New Assigned Requests", helper: "Newly assigned pickups" },
  { label: "Scheduled Pickups", helper: "Upcoming scheduled collections" },
  { label: "Collected Requests", helper: "Picked up & weighed" },
  { label: "Completed Requests", helper: "Finished & verified" },
  { label: "Total Collected Waste Weight", helper: "Measured in kg" },
] as const;

export default function OperatorDashboardPage() {
  const { data: session } = useSession();

  const [apiStatus, setApiStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [apiError, setApiError] = useState("");
  const [verifiedOperatorId, setVerifiedOperatorId] = useState<string | null>(
    null
  );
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

        const data = (await response.json()) as ProtectedOperatorResponse;
        if (!active) return;

        setVerifiedOperatorId(data.user?.id ?? session?.user?.id ?? null);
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
  }, [reloadKey, session?.user?.id]);

  return (
    <OperatorGuard>
      <OperatorShell
        title={`Operator Dashboard${session?.user?.name ? ` — ${session.user.name}` : ""}`}
        subtitle="Track assigned waste pickups, collection statistics, and category distribution."
      >
        {/* Backend Verification Banner */}
        {apiStatus === "loading" ? (
          <div className="mb-8 flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-4 text-sm text-zinc-600 shadow-xs">
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
              aria-hidden="true"
            />
            <span>Verifying authenticated operator session...</span>
          </div>
        ) : apiStatus === "error" ? (
          <div
            role="alert"
            className="mb-8 flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 sm:flex-row sm:items-center"
          >
            <div>
              <p className="text-sm font-semibold text-zinc-900">
                Operator API verification unavailable
              </p>
              <p className="mt-1 text-xs text-zinc-600">
                {apiError ||
                  "Could not reach /api/protected/operator with your JWT session."}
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
              Authenticated operator JWT session verified with Express backend.
            </p>
            {verifiedOperatorId ? (
              <span className="font-mono text-xs text-emerald-700">
                ID: {verifiedOperatorId}
              </span>
            ) : null}
          </div>
        )}

        {/* Overview Summary Cards */}
        <section aria-labelledby="operator-summary-heading">
          <h2 id="operator-summary-heading" className="sr-only">
            Operator summary metrics
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {OPERATOR_SUMMARY_CARDS.map((card) => (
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

        {/* Collection Statistics & Waste Category Distribution */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
            <h2 className="text-base font-semibold text-zinc-900">
              Collection Statistics
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Breakdown of assigned, scheduled, collected, and completed jobs.
            </p>
            <div className="mt-5 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/25 p-6 text-center">
              <p className="text-sm font-medium text-zinc-800">
                Operator statistics endpoint not yet implemented
              </p>
              <p className="mt-1 text-xs text-zinc-600">
                Live operator metrics will appear here once the backend
                statistics endpoint is available.
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-zinc-900">
                  Waste Category Distribution
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Collected weight share across waste streams.
                </p>
              </div>
              <Link
                href="/operator/requests"
                className="inline-flex h-9 items-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Assigned Requests
              </Link>
            </div>
            <div className="mt-5 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/25 p-6 text-center">
              <p className="text-sm font-medium text-zinc-800">
                No category distribution data available yet
              </p>
              <p className="mt-1 text-xs text-zinc-600">
                Distribution metrics will populate from verified operator
                collection records.
              </p>
            </div>
          </section>
        </div>
      </OperatorShell>
    </OperatorGuard>
  );
}
