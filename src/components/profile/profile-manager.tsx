"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ImageUploadField } from "@/components/ui/image-upload-field";
import { apiFetch } from "@/lib/auth";
import { getSession } from "@/lib/auth-client";
import { formatDate, readApiError } from "@/lib/collections";
import { validatePhoneNumber } from "@/lib/phone";

export interface UserProfileData {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  image: string | null;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export function ProfileManager() {
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [draftName, setDraftName] = useState("");
  const [draftPhone, setDraftPhone] = useState("");
  const [draftImage, setDraftImage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const retry = useCallback(() => {
    setLoadState("loading");
    setErrorMessage("");
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const response = await apiFetch("/api/profile");
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `Failed to load profile (status ${response.status})`
            )
          );
        }

        const data = (await response.json()) as { user?: UserProfileData };
        if (!active) return;

        if (!data.user) {
          throw new Error("Unexpected response from profile service.");
        }

        setProfile(data.user);
        setDraftName(data.user.name || "");
        setDraftPhone(data.user.phone || "");
        setDraftImage(data.user.image || "");
        setLoadState("ready");
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Unable to load user profile."
        );
        setLoadState("error");
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || !profile) return;

    const trimmedName = draftName.trim();
    if (!trimmedName) {
      setFeedback({
        type: "error",
        message: "Full name cannot be empty.",
      });
      return;
    }

    if (trimmedName.length > 100) {
      setFeedback({
        type: "error",
        message: "Full name must not exceed 100 characters.",
      });
      return;
    }

    const trimmedPhone = draftPhone.trim();
    const shouldSendPhone =
      Boolean(trimmedPhone) || Boolean(profile.phone);
    let validatedPhone: string | undefined;

    if (shouldSendPhone) {
      const phoneCheck = validatePhoneNumber(draftPhone, { required: true });
      if (!phoneCheck.valid || !phoneCheck.phone) {
        setFeedback({
          type: "error",
          message: phoneCheck.error || "Please enter a valid phone number.",
        });
        return;
      }
      validatedPhone = phoneCheck.phone;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const normalizedImage = draftImage.trim() ? draftImage.trim() : null;
      const response = await apiFetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          ...(validatedPhone !== undefined ? { phone: validatedPhone } : {}),
          image: normalizedImage,
        }),
      });

      if (!response.ok) {
        setFeedback({
          type: "error",
          message: await readApiError(response, "Unable to update profile."),
        });
        return;
      }

      const data = (await response.json()) as {
        user?: UserProfileData;
        message?: string;
      };

      if (data.user) {
        setProfile(data.user);
        setDraftName(data.user.name || "");
        setDraftPhone(data.user.phone || "");
        setDraftImage(data.user.image || "");
      }

      await getSession({ query: { disableCookieCache: true } });
      router.refresh();

      setFeedback({
        type: "success",
        message: data.message || "Your profile has been updated.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while updating your profile.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  if (loadState === "loading") {
    return (
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="h-72 animate-pulse rounded-2xl border border-emerald-100 bg-white" />
        <div className="h-80 animate-pulse rounded-2xl border border-emerald-100 bg-white lg:col-span-2" />
      </div>
    );
  }

  if (loadState === "error" || !profile) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center"
      >
        <h2 className="text-base font-semibold text-zinc-900">
          Unable to load profile
        </h2>
        <p className="mt-1.5 text-sm text-zinc-600">{errorMessage}</p>
        <button
          type="button"
          onClick={retry}
          className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const avatarInitial =
    profile.name?.trim().charAt(0).toUpperCase() ||
    profile.email?.trim().charAt(0).toUpperCase() ||
    "U";
  const hasUnsavedChanges =
    draftName.trim() !== (profile.name || "") ||
    draftPhone.trim() !== (profile.phone || "") ||
    (draftImage.trim() || "") !== (profile.image || "");

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Account Overview Card */}
      <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-4">
          {profile.image ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={profile.image}
              alt={profile.name || "Profile avatar"}
              className="h-16 w-16 shrink-0 rounded-full border border-emerald-200 object-cover"
            />
          ) : (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xl font-bold text-white">
              {avatarInitial}
            </span>
          )}
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-zinc-900">
              {profile.name || "EcoTrack User"}
            </h2>
            <p className="truncate text-xs text-zinc-500">{profile.email}</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-emerald-700">
                {profile.role}
              </span>
              <span
                className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  profile.isActive
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {profile.isActive ? "Active" : "Inactive"}
              </span>
            </div>
          </div>
        </div>

        <dl className="mt-6 space-y-3.5 border-t border-zinc-100 pt-5 text-sm">
          <div>
            <dt className="text-xs font-medium text-zinc-500">Phone Number</dt>
            <dd className="mt-0.5 font-mono text-xs font-medium text-zinc-900">
              {profile.phone || "Not provided"}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-zinc-500">Email Status</dt>
            <dd className="mt-0.5 font-medium text-zinc-900">
              {profile.emailVerified ? "Verified" : "Unverified"}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-zinc-500">Member Since</dt>
            <dd className="mt-0.5 font-medium text-zinc-900">
              {profile.createdAt ? formatDate(profile.createdAt) : "—"}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-zinc-500">Last Updated</dt>
            <dd className="mt-0.5 font-medium text-zinc-900">
              {profile.updatedAt ? formatDate(profile.updatedAt) : "—"}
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
          Update your display name and profile photo. Email, role, and account
          status are read-only and managed by the server.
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

          <ImageUploadField
            label="Profile Photo"
            purpose="profile"
            value={draftImage}
            onChange={(url) => {
              setDraftImage(url);
              setFeedback(null);
            }}
            disabled={isSaving}
            helperText="Optional. JPEG, PNG, or WebP up to 5 MB."
          />

          <div className="grid gap-4 sm:grid-cols-2">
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
                maxLength={100}
                value={draftName}
                onChange={(e) => {
                  setDraftName(e.target.value);
                  setFeedback(null);
                }}
                placeholder="Your full name"
                className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-950 outline-none transition-colors focus:border-emerald-600"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-phone"
                className="block text-sm font-medium text-zinc-800"
              >
                Phone Number
              </label>
              <input
                id="profile-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                required={Boolean(profile.phone)}
                maxLength={25}
                value={draftPhone}
                onChange={(e) => {
                  setDraftPhone(e.target.value);
                  setFeedback(null);
                }}
                placeholder="+1 555 123 4567"
                className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-950 outline-none transition-colors focus:border-emerald-600"
              />
              {!profile.phone ? (
                <p className="text-[11px] text-zinc-500">
                  No phone number on file yet. Add one to keep your contact info
                  up to date.
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
                value={profile.email}
                className="h-11 w-full cursor-not-allowed rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-500"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-role"
                className="block text-sm font-medium text-zinc-800"
              >
                Account Role
              </label>
              <input
                id="profile-role"
                type="text"
                disabled
                value={profile.role}
                className="h-11 w-full cursor-not-allowed rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm capitalize text-zinc-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            {hasUnsavedChanges ? (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  setDraftName(profile.name || "");
                  setDraftPhone(profile.phone || "");
                  setDraftImage(profile.image || "");
                  setFeedback(null);
                }}
                className="inline-flex h-11 items-center justify-center rounded-full border border-zinc-200 bg-white px-5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-60"
              >
                Reset
              </button>
            ) : null}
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
  );
}
