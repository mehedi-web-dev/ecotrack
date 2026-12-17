"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminShell } from "@/components/admin/admin-shell";
import { apiFetch } from "@/lib/auth";

interface AdminCategory {
  _id: string;
  name: string;
  description: string;
  image: string;
  acceptedWaste: string[];
  pricePerKg: number;
  isActive: boolean;
}

interface CategoryFormState {
  name: string;
  description: string;
  image: string;
  acceptedWasteText: string;
  pricePerKg: string;
  isActive: boolean;
}

const EMPTY_FORM: CategoryFormState = {
  name: "",
  description: "",
  image: "",
  acceptedWasteText: "",
  pricePerKg: "",
  isActive: true,
};

function parseAcceptedWaste(text: string): string[] {
  return text
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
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
    // Ignore JSON parse errors
  }
  return fallback;
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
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
  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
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

    async function loadCategories() {
      try {
        const response = await apiFetch("/api/categories/admin");
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readErrorMessage(
              response,
              `Failed to load categories (status ${response.status})`
            )
          );
        }

        const payload = (await response.json()) as {
          categories?: AdminCategory[];
        };
        if (!active) return;

        setCategories(Array.isArray(payload.categories) ? payload.categories : []);
        setStatus("ready");
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Unable to load admin categories."
        );
        setStatus("error");
      }
    }

    loadCategories();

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

  function openEditModal(category: AdminCategory) {
    setModalMode("edit");
    setEditingId(category._id);
    setForm({
      name: category.name,
      description: category.description,
      image: category.image,
      acceptedWasteText: category.acceptedWaste.join(", "),
      pricePerKg: String(category.pricePerKg),
      isActive: category.isActive,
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
    const acceptedWaste = parseAcceptedWaste(form.acceptedWasteText);
    const pricePerKg = Number(form.pricePerKg);

    if (!name || !description || !image) {
      setFormError("Name, description, and image URL are required.");
      return;
    }

    if (acceptedWaste.length === 0) {
      setFormError("Provide at least one accepted waste example.");
      return;
    }

    if (
      form.pricePerKg.trim() === "" ||
      !Number.isFinite(pricePerKg) ||
      pricePerKg < 0
    ) {
      setFormError("Price per kg must be a valid non-negative number.");
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    const payload = {
      name,
      description,
      image,
      acceptedWaste,
      pricePerKg,
      isActive: form.isActive,
    };

    try {
      if (modalMode === "create") {
        const response = await apiFetch("/api/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          setFormError(
            await readErrorMessage(response, "Unable to create category.")
          );
          setIsSubmitting(false);
          return;
        }

        const data = (await response.json()) as { category?: AdminCategory };
        if (data.category) {
          setCategories((prev) => [data.category!, ...prev]);
        }
        setBanner({
          type: "success",
          message: `Category "${name}" created successfully.`,
        });
      } else if (modalMode === "edit" && editingId) {
        const response = await apiFetch(`/api/categories/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          setFormError(
            await readErrorMessage(response, "Unable to update category.")
          );
          setIsSubmitting(false);
          return;
        }

        const data = (await response.json()) as { category?: AdminCategory };
        if (data.category) {
          setCategories((prev) =>
            prev.map((item) =>
              item._id === editingId ? data.category! : item
            )
          );
        }
        setBanner({
          type: "success",
          message: `Category "${name}" updated successfully.`,
        });
      }

      setModalMode(null);
      setEditingId(null);
    } catch {
      setFormError("Network error while saving category.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggleActive(category: AdminCategory) {
    if (busyId) return;
    setBusyId(category._id);
    setBanner(null);

    try {
      const response = await apiFetch(`/api/categories/${category._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !category.isActive }),
      });

      if (!response.ok) {
        setBanner({
          type: "error",
          message: await readErrorMessage(
            response,
            "Unable to update category status."
          ),
        });
        return;
      }

      const data = (await response.json()) as { category?: AdminCategory };
      if (data.category) {
        setCategories((prev) =>
          prev.map((item) =>
            item._id === category._id ? data.category! : item
          )
        );
      }
      setBanner({
        type: "success",
        message: `Category "${category.name}" ${
          category.isActive ? "deactivated" : "activated"
        }.`,
      });
    } catch {
      setBanner({
        type: "error",
        message: "Network error while updating category status.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(category: AdminCategory) {
    if (busyId) return;
    if (
      !window.confirm(
        `Delete "${category.name}"? If used in collection records, it will be deactivated instead.`
      )
    ) {
      return;
    }

    setBusyId(category._id);
    setBanner(null);

    try {
      const response = await apiFetch(`/api/categories/${category._id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        setBanner({
          type: "error",
          message: await readErrorMessage(
            response,
            "Unable to delete category."
          ),
        });
        return;
      }

      const data = (await response.json()) as {
        deleted?: boolean;
        deactivated?: boolean;
        message?: string;
        category?: AdminCategory;
      };

      if (data.deactivated && data.category) {
        setCategories((prev) =>
          prev.map((item) =>
            item._id === category._id ? data.category! : item
          )
        );
        setBanner({
          type: "success",
          message:
            data.message ||
            `Category "${category.name}" is referenced in collections and was deactivated.`,
        });
      } else {
        setCategories((prev) =>
          prev.filter((item) => item._id !== category._id)
        );
        setBanner({
          type: "success",
          message:
            data.message || `Category "${category.name}" deleted successfully.`,
        });
      }
    } catch {
      setBanner({
        type: "error",
        message: "Network error while deleting category.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminGuard>
      <AdminShell
        title="Category Management"
        subtitle="Create, edit, activate, deactivate, or delete waste categories."
      >
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-sm text-zinc-600">
            Showing{" "}
            <span className="font-semibold text-zinc-900">
              {categories.length}
            </span>{" "}
            {categories.length === 1 ? "category" : "categories"}
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            + Add Category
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-56 animate-pulse rounded-2xl border border-emerald-100 bg-white"
              />
            ))}
          </div>
        ) : status === "error" ? (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center"
          >
            <h2 className="text-base font-semibold text-zinc-900">
              Unable to load categories
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">{loadError}</p>
            <button
              type="button"
              onClick={retryLoad}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Retry
            </button>
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-10 text-center">
            <h2 className="text-base font-semibold text-zinc-900">
              No waste categories created yet
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              Add your first waste category to publish it to customers and
              collection services.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Create Category
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => {
              const isBusy = busyId === category._id;
              return (
                <article
                  key={category._id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-xs"
                >
                  <div>
                    <div className="relative h-36 w-full bg-emerald-50">
                      {category.image ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={category.image}
                          alt={category.name}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                      <span
                        className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          category.isActive
                            ? "bg-emerald-600 text-white"
                            : "bg-zinc-700 text-white"
                        }`}
                      >
                        {category.isActive ? "Active" : "Inactive"}
                      </span>
                      <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 font-mono text-xs font-semibold text-zinc-900">
                        ${category.pricePerKg.toFixed(2)}/kg
                      </span>
                    </div>

                    <div className="p-5">
                      <h2 className="text-lg font-semibold text-zinc-900">
                        {category.name}
                      </h2>
                      <p className="mt-1.5 text-sm text-zinc-600">
                        {category.description}
                      </p>

                      {category.acceptedWaste.length > 0 ? (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {category.acceptedWaste.map((item) => (
                            <span
                              key={item}
                              className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-zinc-100 px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(category)}
                      disabled={isBusy}
                      className="inline-flex h-8 items-center rounded-full border border-zinc-200 px-3 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-50 disabled:opacity-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(category)}
                      disabled={isBusy}
                      className="inline-flex h-8 items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-50"
                    >
                      {category.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(category)}
                      disabled={isBusy}
                      className="ml-auto inline-flex h-8 items-center rounded-full border border-red-200 px-3 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Create / Edit Modal */}
        {modalMode ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-form-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs"
            onClick={closeModal}
          >
            <div
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-emerald-100 bg-white p-6 shadow-2xl sm:p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2
                  id="category-form-title"
                  className="text-xl font-bold text-zinc-900"
                >
                  {modalMode === "create"
                    ? "Create Waste Category"
                    : "Edit Waste Category"}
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
                    htmlFor="cat-name"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Category Name
                  </label>
                  <input
                    id="cat-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g. Plastics"
                    className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="cat-description"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Description
                  </label>
                  <textarea
                    id="cat-description"
                    rows={3}
                    required
                    value={form.description}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Describe this waste stream and sorting rules"
                    className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="cat-image"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Image URL
                  </label>
                  <input
                    id="cat-image"
                    type="text"
                    required
                    value={form.image}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, image: e.target.value }))
                    }
                    placeholder="https://example.com/plastics.jpg"
                    className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="cat-accepted"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Accepted Waste Examples (comma-separated)
                  </label>
                  <input
                    id="cat-accepted"
                    type="text"
                    required
                    value={form.acceptedWasteText}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        acceptedWasteText: e.target.value,
                      }))
                    }
                    placeholder="PET bottles, HDPE jugs, clean containers"
                    className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="cat-price"
                      className="block text-sm font-medium text-zinc-800"
                    >
                      Price per kg ($)
                    </label>
                    <input
                      id="cat-price"
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={form.pricePerKg}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          pricePerKg: e.target.value,
                        }))
                      }
                      placeholder="0.50"
                      className="h-10 w-full rounded-xl border border-zinc-200 px-3.5 text-sm outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div className="flex items-end pb-2">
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
                      Active category
                    </label>
                  </div>
                </div>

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
                        ? "Create Category"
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
