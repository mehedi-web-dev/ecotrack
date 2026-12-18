"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminShell } from "@/components/admin/admin-shell";
import { ServiceCard } from "@/components/services/service-card";
import { ImageUploadField } from "@/components/ui/image-upload-field";
import { apiFetch } from "@/lib/auth";
import { readApiError } from "@/lib/collections";
import { normalizeServices, type EcoService } from "@/lib/services";

interface ServiceFormState {
  name: string;
  description: string;
  image: string;
  highlightsText: string;
  isActive: boolean;
}

const EMPTY_FORM: ServiceFormState = {
  name: "",
  description: "",
  image: "",
  highlightsText: "",
  isActive: true,
};

function parseHighlights(text: string): string[] {
  return text
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function AdminServicesPage() {
  const [services, setServices] = useState<EcoService[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [banner, setBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ServiceFormState>(EMPTY_FORM);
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

    async function loadServices() {
      try {
        const response = await apiFetch("/api/services/admin");
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `Failed to load services (status ${response.status})`
            )
          );
        }

        const payload: unknown = await response.json();
        if (!active) return;

        setServices(normalizeServices(payload, false));
        setStatus("ready");
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : "Unable to load services."
        );
        setStatus("error");
      }
    }

    loadServices();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  function openCreateModal() {
    setModalMode("create");
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
  }

  function openEditModal(service: EcoService) {
    setModalMode("edit");
    setEditingId(service._id);
    setForm({
      name: service.name,
      description: service.description,
      image: service.image || "",
      highlightsText: service.highlights.join(", "),
      isActive: service.isActive,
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
    const description = form.description.trim();
    const image = form.image.trim();
    const highlights = parseHighlights(form.highlightsText);

    if (!name || !description) {
      setFormError("Service name and description are required.");
      return;
    }

    setFormError("");
    setIsSubmitting(true);
    setBanner(null);

    const payload = {
      name,
      description,
      image,
      highlights,
      isActive: form.isActive,
    };

    try {
      if (modalMode === "create") {
        const response = await apiFetch("/api/services", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          setFormError(
            await readApiError(response, "Unable to create service.")
          );
          setIsSubmitting(false);
          return;
        }

        const data = (await response.json()) as { service?: EcoService };
        if (data.service) {
          setServices((prev) => [data.service!, ...prev]);
        }
        setBanner({
          type: "success",
          message: `Service "${name}" created successfully.`,
        });
      } else if (modalMode === "edit" && editingId) {
        const response = await apiFetch(`/api/services/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          setFormError(
            await readApiError(response, "Unable to update service.")
          );
          setIsSubmitting(false);
          return;
        }

        const data = (await response.json()) as { service?: EcoService };
        if (data.service) {
          setServices((prev) =>
            prev.map((item) =>
              item._id === editingId ? data.service! : item
            )
          );
        }
        setBanner({
          type: "success",
          message: `Service "${name}" updated successfully.`,
        });
      }

      setModalMode(null);
      setEditingId(null);
    } catch {
      setFormError("Network error while saving service.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggleStatus(service: EcoService) {
    if (busyId) return;
    setBusyId(service._id);
    setBanner(null);

    try {
      const response = await apiFetch(`/api/services/${service._id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !service.isActive }),
      });

      if (!response.ok) {
        setBanner({
          type: "error",
          message: await readApiError(
            response,
            "Unable to update service status."
          ),
        });
        return;
      }

      const data = (await response.json()) as { service?: EcoService };
      if (data.service) {
        setServices((prev) =>
          prev.map((item) => (item._id === service._id ? data.service! : item))
        );
      }
      setBanner({
        type: "success",
        message: `Service "${service.name}" ${
          service.isActive ? "deactivated" : "activated"
        }.`,
      });
    } catch {
      setBanner({
        type: "error",
        message: "Network error while updating service status.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(service: EcoService) {
    if (busyId) return;
    if (!window.confirm(`Delete "${service.name}"?`)) {
      return;
    }

    setBusyId(service._id);
    setBanner(null);

    try {
      const response = await apiFetch(`/api/services/${service._id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        setBanner({
          type: "error",
          message: await readApiError(response, "Unable to delete service."),
        });
        return;
      }

      setServices((prev) => prev.filter((item) => item._id !== service._id));
      setBanner({
        type: "success",
        message: `Service "${service.name}" deleted.`,
      });
    } catch {
      setBanner({
        type: "error",
        message: "Network error while deleting service.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminGuard>
      <AdminShell
        title="Services Management"
        subtitle="Create, edit, activate, deactivate, or delete public EcoTrack services."
      >
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-sm text-zinc-600">
            Showing{" "}
            <span className="font-semibold text-zinc-900">
              {services.length}
            </span>{" "}
            {services.length === 1 ? "service" : "services"}
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            + Add Service
          </button>
        </div>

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
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-60 animate-pulse rounded-2xl border border-emerald-100 bg-white"
              />
            ))}
          </div>
        ) : status === "error" ? (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center"
          >
            <h2 className="text-base font-semibold text-zinc-900">
              Unable to load services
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
        ) : services.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-10 text-center">
            <h2 className="text-base font-semibold text-zinc-900">
              No services created yet
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              Add your first EcoTrack service to publish it on the public
              Services page.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-5 inline-flex h-10 items-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Create Service
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => {
              const isBusy = busyId === service._id;
              return (
                <ServiceCard
                  key={service._id}
                  service={service}
                  showStatusBadge
                  footer={
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(service)}
                        disabled={isBusy}
                        className="inline-flex h-8 items-center rounded-full border border-zinc-200 px-3 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(service)}
                        disabled={isBusy}
                        className="inline-flex h-8 items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        {service.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(service)}
                        disabled={isBusy}
                        className="ml-auto inline-flex h-8 items-center rounded-full border border-red-200 px-3 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  }
                />
              );
            })}
          </div>
        )}

        {/* Create / Edit Modal */}
        {modalMode ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-form-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs"
            onClick={closeModal}
          >
            <div
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-emerald-100 bg-white p-6 shadow-2xl sm:p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2
                  id="service-form-title"
                  className="text-xl font-bold text-zinc-900"
                >
                  {modalMode === "create"
                    ? "Create Service"
                    : "Edit Service"}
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
                    htmlFor="svc-name"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Service Name *
                  </label>
                  <input
                    id="svc-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g. E-waste Collection"
                    className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="svc-description"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Description *
                  </label>
                  <textarea
                    id="svc-description"
                    rows={3}
                    required
                    value={form.description}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Describe what this service includes"
                    className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <ImageUploadField
                  label="Service Image (Optional)"
                  purpose="general"
                  value={form.image}
                  onChange={(url) =>
                    setForm((prev) => ({ ...prev, image: url }))
                  }
                  disabled={isSubmitting}
                />

                <div className="space-y-1.5">
                  <label
                    htmlFor="svc-highlights"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Highlights (Optional, comma-separated)
                  </label>
                  <input
                    id="svc-highlights"
                    type="text"
                    value={form.highlightsText}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        highlightsText: e.target.value,
                      }))
                    }
                    placeholder="Doorstep pickup, Certified disposal"
                    className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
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
                  Active service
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
                        ? "Create Service"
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
