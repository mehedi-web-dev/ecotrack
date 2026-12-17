"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CustomerGuard } from "@/components/dashboard/customer-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { apiFetch } from "@/lib/auth";
import { authClient, getSession, useSession } from "@/lib/auth-client";

export default function CustomerProfilePage() {
  const { data: session, isPending } = useSession();
  const user = session?.user;

  const [draftName, setDraftName] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [backendVerified, setBackendVerified] = useState<boolean | null>(null);

  const name = draftName ?? user?.name ?? "";

  useEffect(() => {
    let active = true;

    async function verifyCustomerToken() {
      try {
        const response = await apiFetch("/api/protected/customer");
        if (active) {
          setBackendVerified(response.ok);
        }
      } catch {
        if (active) {
          setBackendVerified(false);
        }
      }
    }

    verifyCustomerToken();

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFeedback({
        type: "error",
        message: "Full name cannot be empty.",
      });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const { error } = await authClient.updateUser({
        name: trimmedName,
      });

      if (error) {
        setFeedback({
          type: "error",
          message: error.message || "Unable to update profile.",
        });
        setIsSaving(false);
        return;
      }

      await getSession();
      setDraftName(null);
      setFeedback({
        type: "success",
        message: "Your profile has been updated.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Unable to connect to the authentication server.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <CustomerGuard>
      <DashboardShell
        title="Customer Profile"
        subtitle="View your account details and update your display name."
      >
        {isPending ? (
          <div className="space-y-4">
            <div className="h-40 animate-pulse rounded-2xl bg-white" />
            <div className="h-64 animate-pulse rounded-2xl bg-white" />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Account Summary Card */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
              <h2 className="text-base font-semibold text-zinc-900">
                Account Overview
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Synced with your Better Auth session.
              </p>

              <dl className="mt-5 space-y-4 text-sm">
                <div>
                  <dt className="text-xs font-medium text-zinc-500">
                    Full Name
                  </dt>
                  <dd className="mt-0.5 font-medium text-zinc-900">
                    {user?.name || "—"}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-zinc-500">
                    Email Address
                  </dt>
                  <dd className="mt-0.5 font-medium text-zinc-900">
                    {user?.email || "—"}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-zinc-500">
                    Account Role
                  </dt>
                  <dd className="mt-1">
                    <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-emerald-700">
                      {user?.role || "customer"}
                    </span>
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-zinc-500">
                    API Session Status
                  </dt>
                  <dd className="mt-0.5 text-xs font-medium text-zinc-700">
                    {backendVerified === null
                      ? "Checking..."
                      : backendVerified
                        ? "Verified (JWT + Session)"
                        : "Session active (API offline)"}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Profile Update Form */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs lg:col-span-2">
              <h2 className="text-base font-semibold text-zinc-900">
                Update Profile
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Update your customer display name. Role and email permissions
                are managed securely by the server.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                {feedback ? (
                  <div
                    role="alert"
                    className={`rounded-xl border px-4 py-3 text-sm ${
                      feedback.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {feedback.message}
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-name"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Full Name
                  </label>
                  <input
                    id="profile-name"
                    name="name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="Your full name"
                    className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-950 outline-none transition-colors focus:border-emerald-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-email"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Email Address
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    disabled
                    value={user?.email || ""}
                    className="h-11 w-full cursor-not-allowed rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSaving ? "Saving changes..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </DashboardShell>
    </CustomerGuard>
  );
}
