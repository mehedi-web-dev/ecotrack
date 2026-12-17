"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminShell } from "@/components/admin/admin-shell";
import { apiFetch } from "@/lib/auth";
import { formatDate, readApiError } from "@/lib/collections";

interface AdminServiceArea {
  _id: string;
  name: string;
  city: string;
  description?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface AreaFormState {
  name: string;
  city: string;
  description: string;
  isActive: boolean;
}

const EMPTY_FORM: AreaFormState = {
  name: "",
  city: "",
  description: "",
  isActive: true,
};

export default function AdminAreasPage() {
  const [areas, setAreas] = useState<AdminServiceArea[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<
    "all" | "active" | "inactive"
  >("all");

  const [banner, setBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AreaFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const retryLoad = useCallback(() => {
    setStatus("loading");
    setLoadError("");
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadAreas() {
      try {
        const response = await apiFetch("/api/areas/admin");
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `Failed to load service areas (status ${response.status})`
            )
          );
        }

        const payload = (await response.json()) as {
          areas?: AdminServiceArea[];
        };
        if (!active) return;

        setAreas(Array.isArray(payload.areas) ? payload.areas : []);
        setStatus("ready");
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Unable to load service areas."
        );
        setStatus("error");
      }
    }

    loadAreas();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const filteredAreas = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return areas.filter((area) => {
      if (activeFilter === "active" && !area.isActive) return false;
      if (activeFilter === "inactive" && area.isActive) return false;
      if (!query) return true;
      return (
        area.name.toLowerCase().includes(query) ||
        area.city.toLowerCase().includes(query) ||
        (area.description && area.description.toLowerCase().includes(query))
      );
    });
  }, [areas, searchQuery, activeFilter]);

  function openCreateModal() {
    setModalMode("create");
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
  }

  function openEditModal(area: AdminServiceArea) {
    setModalMode("edit");
    setEditingId(area._id);
    setForm({
      name: area.name,
      city: area.city,
      description: area.description || "",
      isActive: area.isActive,
    });
    setFormError("");
  }

  function closeModal() {
    if (isSubmitting) return;
    setModalMode(null);
    setEditingId(null);
    setFormError("");
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const name = form.name.trim();
    const city = form.city.trim();
    const description = form.description.trim();

    if (!name || !city) {
      setFormError("Area name and city are required.");
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    const payload = {
      name,
      city,
      description,
      isActive: form.isActive,
    };

    try {
      if (modalMode === "create") {
        const response = await apiFetch("/api/areas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          setFormError(
            await readApiError(response, "Unable to create service area.")
          );
          setIsSubmitting(false);
          return;
        }

        const data = (await response.json()) as { area?: AdminServiceArea };
        if (data.area) {
          setAreas((prev) => [data.area!, ...prev]);
        }
        setBanner({
          type: "success",
          message: `Service area "${name}" (${city}) created successfully.`,
        });
      } else if (modalMode === "edit" && editingId) {
        const response = await apiFetch(`/api/areas/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          setFormError(
            await readApiError(response, "Unable to update service area.")
          );
          setIsSubmitting(false);
          return;
        }

        const data = (await response.json()) as { area?: AdminServiceArea };
        if (data.area) {
          setAreas((prev) =>
            prev.map((item) => (item._id === editingId ? data.area! : item))
          );
        }
        setBanner({
          type: "success",
          message: `Service area "${name}" (${city}) updated successfully.`,
        });
      }

      setModalMode(null);
      setEditingId(null);
    } catch {
      setFormError("Network error while saving service area.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggleActive(area: AdminServiceArea) {
    if (busyId) return;
    setBusyId(area._id);
    setBanner(null);

    try {
      const response = await apiFetch(`/api/areas/${area._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !area.isActive }),
      });

      if (!response.ok) {
        setBanner({
          type: "error",
          message: await readApiError(
            response,
            "Unable to update service area status."
          ),
        });
        return;
      }

      const data = (await response.json()) as { area?: AdminServiceArea };
      if (data.area) {
        setAreas((prev) =>
          prev.map((item) => (item._id === area._id ? data.area! : item))
        );
      }
      setBanner({
        type: "success",
        message: `Service area "${area.name}" ${
          area.isActive ? "deactivated" : "activated"
        }.`,
      });
    } catch {
      setBanner({
        type: "error",
        message: "Network error while updating service area status.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(area: AdminServiceArea) {
    if (busyId) return;
    if (
      !window.confirm(
        `Delete "${area.name}" (${area.city})? If referenced by collection requests, it will be deactivated instead.`
      )
    ) {
      return;
    }

    setBusyId(area._id);
    setBanner(null);

    try {
      const response = await apiFetch(`/api/areas/${area._id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        setBanner({
          type: "error",
          message: await readApiError(
            response,
            "Unable to delete service area."
          ),
        });
        return;
      }

      const data = (await response.json()) as {
        deleted?: boolean;
        deactivated?: boolean;
        message?: string;
        area?: AdminServiceArea;
      };

      if (data.deactivated && data.area) {
        setAreas((prev) =>
          prev.map((item) => (item._id === area._id ? data.area! : item))
        );
        setBanner({
          type: "success",
          message:
            data.message ||
            `Service area "${area.name}" is referenced by collection requests and was deactivated instead.`,
        });
      } else {
        setAreas((prev) => prev.filter((item) => item._id !== area._id));
        setBanner({
          type: "success",
          message:
            data.message ||
            `Service area "${area.name}" deleted successfully.`,
        });
      }
    } catch {
      setBanner({
        type: "error",
        message: "Network error while deleting service area.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminGuard>
      <AdminShell
        title="Service Areas"
        subtitle="Create, edit, activate, deactivate, or remove collection service areas."
      >
        {/* Toolbar */}
        <section className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <input
              type="search"
              aria-label="Search service areas"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by area name, city, or description"
              className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600 sm:max-w-xs"
            />

            <select
              aria-label="Filter by status"
              value={activeFilter}
              onChange={(e) =>
                setActiveFilter(
                  e.target.value as "all" | "active" | "inactive"
                )
              }
              className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-emerald-600"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            + Add Service Area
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
              Unable to load service areas
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">{loadError}</p>
            <button
              type="button"
              onClick={retryLoad}
              className="mt-4 inline-flex h-10 items-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Retry
            </button>
          </div>
        ) : filteredAreas.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-10 text-center">
            <h2 className="text-base font-semibold text-zinc-900">
              {areas.length === 0
                ? "No service areas created yet"
                : "No matching service areas"}
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              {areas.length === 0
                ? "Create your first service area so customers can schedule pickups."
                : "Try adjusting your search or status filter."}
            </p>
            {areas.length === 0 ? (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 inline-flex h-10 items-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Create Service Area
              </button>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-emerald-100 bg-white shadow-xs">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-emerald-100 bg-emerald-50/50 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                <tr>
                  <th className="px-5 py-3.5">Area Name</th>
                  <th className="px-5 py-3.5">City</th>
                  <th className="px-5 py-3.5">Description</th>
                  <th className="px-5 py-3.5">Updated</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredAreas.map((area) => {
                  const isBusy = busyId === area._id;
                  return (
                    <tr
                      key={area._id}
                      className="transition-colors hover:bg-emerald-50/20"
                    >
                      <td className="px-5 py-4 font-semibold text-zinc-900">
                        {area.name}
                      </td>
                      <td className="px-5 py-4 text-zinc-700">{area.city}</td>
                      <td className="max-w-xs truncate px-5 py-4 text-xs text-zinc-600">
                        {area.description || "—"}
                      </td>
                      <td className="px-5 py-4 text-xs text-zinc-500">
                        {formatDate(area.updatedAt || area.createdAt)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            area.isActive
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-zinc-200 text-zinc-700"
                          }`}
                        >
                          {area.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(area)}
                            disabled={isBusy}
                            className="inline-flex h-8 items-center rounded-full border border-zinc-200 px-3 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(area)}
                            disabled={isBusy}
                            className="inline-flex h-8 items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                          >
                            {area.isActive ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(area)}
                            disabled={isBusy}
                            className="inline-flex h-8 items-center rounded-full border border-red-200 px-3 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Create / Edit Modal */}
        {modalMode ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="area-form-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs"
            onClick={closeModal}
          >
            <div
              className="w-full max-w-md rounded-3xl border border-emerald-100 bg-white p-6 shadow-2xl sm:p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2
                  id="area-form-title"
                  className="text-xl font-bold text-zinc-900"
                >
                  {modalMode === "create"
                    ? "Create Service Area"
                    : "Edit Service Area"}
                </h2>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close modal"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 text-zinc-500 hover:bg-zinc-100"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleFormSubmit} className="mt-5 space-y-4">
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
                    htmlFor="area-name"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Area Name *
                  </label>
                  <input
                    id="area-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g. Dhanmondi"
                    className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="area-city"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    City *
                  </label>
                  <input
                    id="area-city"
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, city: e.target.value }))
                    }
                    placeholder="e.g. Dhaka"
                    className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="area-description"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Description (Optional)
                  </label>
                  <textarea
                    id="area-description"
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Coverage details or landmarks"
                    className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-zinc-800">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isActive: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-emerald-600"
                  />
                  Active service area
                </label>

                <div className="flex justify-end gap-3 pt-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={isSubmitting}
                    className="inline-flex h-10 items-center justify-center rounded-full border border-zinc-200 px-5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {isSubmitting
                      ? "Saving..."
                      : modalMode === "create"
                        ? "Create Area"
                        : "Save Changes"}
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
