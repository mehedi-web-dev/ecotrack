"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { OperatorGuard } from "@/components/operator/operator-guard";
import { OperatorShell } from "@/components/operator/operator-shell";
import { apiFetch } from "@/lib/auth";

export default function OperatorRequestDetailsPage() {
  const params = useParams<{ id: string }>();
  const requestId = params?.id;

  const [apiStatus, setApiStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [apiError, setApiError] = useState("");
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
  }, [reloadKey]);

  return (
    <OperatorGuard>
      <OperatorShell
        title="Assigned Request Details"
        subtitle={`Inspect pickup details${requestId ? ` for request ${requestId}` : ""}.`}
      >
        <div className="mb-6">
          <Link
            href="/operator/requests"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline"
          >
            &larr; Back to Assigned Requests
          </Link>
        </div>

        {apiStatus === "loading" ? (
          <div className="space-y-4">
            <div className="h-36 animate-pulse rounded-2xl bg-white" />
            <div className="h-48 animate-pulse rounded-2xl bg-white" />
          </div>
        ) : apiStatus === "error" ? (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center"
          >
            <h2 className="text-base font-semibold text-zinc-900">
              Unable to connect to operator backend
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">{apiError}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 inline-flex h-10 items-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
                <h2 className="text-base font-semibold text-zinc-900">
                  Customer &amp; Pickup Information
                </h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div>
                    <dt className="text-xs font-medium text-zinc-500">
                      Customer Information
                    </dt>
                    <dd className="mt-0.5 text-zinc-700">—</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-zinc-500">
                      Pickup Address
                    </dt>
                    <dd className="mt-0.5 text-zinc-700">—</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-zinc-500">
                      Preferred Pickup Date
                    </dt>
                    <dd className="mt-0.5 text-zinc-700">—</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-zinc-500">
                      Customer Instructions
                    </dt>
                    <dd className="mt-0.5 text-zinc-700">—</dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
                <h2 className="text-base font-semibold text-zinc-900">
                  Waste Categories &amp; Estimated Quantities
                </h2>
                <div className="mt-4 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/25 p-6 text-center">
                  <p className="text-sm font-medium text-zinc-900">
                    Operator request details endpoint not yet implemented
                  </p>
                  <p className="mt-1 text-xs text-zinc-600">
                    Customer details, pickup address, waste categories, and
                    instructions for request{" "}
                    <span className="font-mono">{requestId}</span> will load
                    once the backend operator endpoint is available.
                  </p>
                </div>
              </section>
            </div>
          </div>
        )}
      </OperatorShell>
    </OperatorGuard>
  );
}
