"use client";

import { useState, type FormEvent } from "react";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminShell } from "@/components/admin/admin-shell";
import { apiFetch } from "@/lib/auth";
import { useSession } from "@/lib/auth-client";
import { readApiError, type AdminOperator } from "@/lib/collections";
import { validatePhoneNumber } from "@/lib/phone";
import { useAdminOperators } from "@/lib/use-admin-operators";

const PAGE_LIMIT = 10;
const MIN_PASSWORD_LENGTH = 8;

export default function AdminOperatorsPage() {
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const {
    operators,
    pagination,
    status,
    errorMessage,
    retry,
    refresh,
  } = useAdminOperators({
    search: searchQuery,
    page,
    limit: PAGE_LIMIT,
  });

  const [banner, setBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  }

  function handleClearSearch() {
    setSearchInput("");
    setSearchQuery("");
    setPage(1);
  }

  function openCreateModal() {
    setName("");
    setEmail("");
    setPhone("");
    setPassword("");
    setFormError("");
    setShowCreateModal(true);
  }

  function closeCreateModal() {
    if (isCreating) return;
    setShowCreateModal(false);
    setFormError("");
  }

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCreating) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName || !trimmedEmail) {
      setFormError("Name and email address are required.");
      return;
    }

    const phoneCheck = validatePhoneNumber(phone, { required: true });
    if (!phoneCheck.valid || !phoneCheck.phone) {
      setFormError(phoneCheck.error || "Please enter a valid phone number.");
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setFormError(
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
      );
      return;
    }

    setFormError("");
    setIsCreating(true);
    setBanner(null);

    try {
      const response = await apiFetch("/api/admin/operators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          phone: phoneCheck.phone,
          password,
        }),
      });

      if (!response.ok) {
        setFormError(
          await readApiError(response, "Unable to create operator account.")
        );
        setIsCreating(false);
        return;
      }

      setShowCreateModal(false);
      setBanner({
        type: "success",
        message: `Operator account for "${trimmedName}" (${trimmedEmail}) created.`,
      });
      refresh();
    } catch {
      setFormError("Network error while creating operator account.");
    } finally {
      setIsCreating(false);
    }
  }

  async function handleToggleStatus(operator: AdminOperator) {
    if (busyId || operator.id === currentUserId) return;

    const currentlyActive = operator.isActive !== false;
    const nextActive = !currentlyActive;

    setBusyId(operator.id);
    setBanner(null);

    try {
      const response = await apiFetch(
        `/api/admin/operators/${operator.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: nextActive }),
        }
      );

      if (!response.ok) {
        setBanner({
          type: "error",
          message: await readApiError(
            response,
            "Unable to update operator status."
          ),
        });
        return;
      }

      setBanner({
        type: "success",
        message: `Operator "${operator.name || operator.email}" ${
          nextActive ? "activated" : "deactivated"
        }.`,
      });
      refresh();
    } catch {
      setBanner({
        type: "error",
        message: "Network error while updating operator status.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminGuard>
      <AdminShell
        title="Operator Management"
        subtitle="Create operator accounts and manage active status across field collection staff."
      >
        {/* Toolbar */}
        <section className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-1 gap-2 sm:max-w-md"
          >
            <input
              type="search"
              aria-label="Search operators by name, email, or phone"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name, email, or phone"
              className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
            />
            <button
              type="submit"
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Search
            </button>
            {searchQuery ? (
              <button
                type="button"
                onClick={handleClearSearch}
                className="inline-flex h-10 shrink-0 items-center rounded-xl border border-zinc-200 px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Clear
              </button>
            ) : null}
          </form>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            + Add Operator
          </button>
        </section>

        {banner ? (
          <div
            role="alert"
            className={`mb-6 rounded-2xl border px-4 py-3 text-sm ${
              banner.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {banner.message}
          </div>
        ) : null}

        {status === "loading" ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-20 animate-pulse rounded-2xl border border-emerald-100 bg-white"
              />
            ))}
          </div>
        ) : status === "error" ? (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center"
          >
            <h2 className="text-base font-semibold text-zinc-900">
              Unable to load operators
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">{errorMessage}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 inline-flex h-10 items-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Retry
            </button>
          </div>
        ) : operators.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-10 text-center">
            <h2 className="text-base font-semibold text-zinc-900">
              {searchQuery
                ? "No matching operators found"
                : "No operator accounts yet"}
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              {searchQuery
                ? "Try adjusting your search query."
                : "Create your first operator account to assign collection requests."}
            </p>
            {!searchQuery ? (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 inline-flex h-10 items-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Create Operator
              </button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-emerald-100 bg-white shadow-xs">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="border-b border-emerald-100 bg-emerald-50/50 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                  <tr>
                    <th className="px-5 py-3.5">Operator Name</th>
                    <th className="px-5 py-3.5">Email</th>
                    <th className="px-5 py-3.5">Phone</th>
                    <th className="px-5 py-3.5">Role</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Account ID</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {operators.map((op) => {
                    const isActive = op.isActive !== false;
                    const isSelf = op.id === currentUserId;
                    const isBusy = busyId === op.id;

                    return (
                      <tr
                        key={op.id}
                        className="transition-colors hover:bg-emerald-50/20"
                      >
                        <td className="px-5 py-4 font-semibold text-zinc-900">
                          {op.name || "—"}
                        </td>
                        <td className="px-5 py-4 text-zinc-700">{op.email}</td>
                        <td className="px-5 py-4 font-mono text-xs text-zinc-700">
                          {op.phone || "—"}
                        </td>
                        <td className="px-5 py-4 capitalize text-zinc-600">
                          {op.role}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              isActive
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-zinc-200 text-zinc-700"
                            }`}
                          >
                            {isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-5 py-4 font-mono text-xs text-zinc-500">
                          {op.id}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            disabled={isBusy || isSelf}
                            onClick={() => handleToggleStatus(op)}
                            title={
                              isSelf
                                ? "You cannot modify your own account status"
                                : undefined
                            }
                            className="inline-flex h-8 items-center rounded-full border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isActive ? "Deactivate" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 ? (
              <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-white px-5 py-3 text-xs text-zinc-600">
                <span>
                  Page{" "}
                  <span className="font-semibold text-zinc-900">
                    {pagination.page}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-zinc-900">
                    {pagination.totalPages}
                  </span>{" "}
                  ({pagination.total} total)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex h-8 items-center rounded-full border border-zinc-200 px-3.5 font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(pagination.totalPages, p + 1))
                    }
                    className="inline-flex h-8 items-center rounded-full border border-zinc-200 px-3.5 font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* Create Operator Modal */}
        {showCreateModal ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-operator-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs"
            onClick={closeCreateModal}
          >
            <div
              className="w-full max-w-md rounded-3xl border border-emerald-100 bg-white p-6 shadow-2xl sm:p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2
                  id="create-operator-title"
                  className="text-xl font-bold text-zinc-900"
                >
                  Create Operator Account
                </h2>
                <button
                  type="button"
                  onClick={closeCreateModal}
                  aria-label="Close modal"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 text-zinc-500 hover:bg-zinc-100"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="mt-5 space-y-4">
                {formError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                  >
                    {formError}
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <label
                    htmlFor="op-name"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Full Name *
                  </label>
                  <input
                    id="op-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Jordan Lee"
                    className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="op-email"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Email Address *
                  </label>
                  <input
                    id="op-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="operator@ecotrack.example"
                    className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="op-phone"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Phone Number *
                  </label>
                  <input
                    id="op-phone"
                    type="tel"
                    required
                    maxLength={25}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555 123 4567"
                    className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="op-password"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Password *
                  </label>
                  <input
                    id="op-password"
                    type="password"
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-3">
                  <button
                    type="button"
                    onClick={closeCreateModal}
                    disabled={isCreating}
                    className="inline-flex h-10 items-center justify-center rounded-full border border-zinc-200 px-5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {isCreating ? "Creating..." : "Create Operator"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null}
      </AdminShell>
    </AdminGuard>
  );
}
