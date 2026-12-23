"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { getSession, signUp, useSession } from "@/lib/auth-client";
import { getRoleRedirectPath } from "@/lib/auth-roles";
import { validatePhoneNumber } from "@/lib/phone";

const MIN_PASSWORD_LENGTH = 8;

export default function RegisterPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isPending && session?.user) {
      router.replace(getRoleRedirectPath(session.user.role));
    }
  }, [isPending, session, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !phone.trim() || !password) {
      setErrorMessage("Please fill in all required fields.");
      return;
    }

    const phoneCheck = validatePhoneNumber(phone, { required: true });
    if (!phoneCheck.valid || !phoneCheck.phone) {
      setErrorMessage(phoneCheck.error || "Please enter a valid phone number.");
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setErrorMessage(
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
      );
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);

    try {
      // Public registration always creates customer accounts; role is enforced server-side.
      const { data, error } = await signUp.email({
        name: trimmedName,
        email: trimmedEmail,
        phone: phoneCheck.phone,
        password,
      });

      if (error) {
        setErrorMessage(error.message || "Unable to create account.");
        setIsSubmitting(false);
        return;
      }

      const userFromSignUp = data?.user as { role?: unknown } | undefined;
      if (userFromSignUp?.role) {
        router.replace(getRoleRedirectPath(userFromSignUp.role));
        return;
      }

      const sessionResult = await getSession();
      const role = sessionResult.data?.user?.role;
      router.replace(getRoleRedirectPath(role));
    } catch {
      setErrorMessage("Unable to create account right now. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join EcoTrack to manage your pickups and recycling"
      footerPrompt="Already have an account?"
      footerLinkText="Sign in"
      footerHref="/login"
    >
      {isPending || session?.user ? (
        <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
          <div
            className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
            aria-hidden="true"
          />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {session?.user
              ? "Redirecting to your dashboard..."
              : "Checking session..."}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
        <GoogleSignInButton
          label="Sign up with Google"
          disabled={isSubmitting}
          onError={(msg) => setErrorMessage(msg)}
        />

        <div className="relative flex items-center">
          <div className="w-full border-t border-black/[.08] dark:border-white/[.145]" />
          <span className="shrink-0 bg-white px-3 text-xs uppercase tracking-wider text-zinc-500 dark:bg-zinc-950 dark:text-zinc-400">
            or
          </span>
          <div className="w-full border-t border-black/[.08] dark:border-white/[.145]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {errorMessage ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
            >
              {errorMessage}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label
              htmlFor="register-name"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Full name
            </label>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
              className="h-11 w-full rounded-xl border border-black/[.12] bg-transparent px-3.5 text-sm text-zinc-950 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-950 dark:border-white/[.16] dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-email"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Email
            </label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-xl border border-black/[.12] bg-transparent px-3.5 text-sm text-zinc-950 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-950 dark:border-white/[.16] dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-phone"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Phone number
            </label>
            <input
              id="register-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              required
              maxLength={25}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 123 4567"
              className="h-11 w-full rounded-xl border border-black/[.12] bg-transparent px-3.5 text-sm text-zinc-950 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-950 dark:border-white/[.16] dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-password"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Password
            </label>
            <input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="h-11 w-full rounded-xl border border-black/[.12] bg-transparent px-3.5 text-sm text-zinc-950 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-950 dark:border-white/[.16] dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-confirm-password"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Confirm password
            </label>
            <input
              id="register-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="h-11 w-full rounded-xl border border-black/[.12] bg-transparent px-3.5 text-sm text-zinc-950 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-950 dark:border-white/[.16] dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-11 w-full items-center justify-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-[#383838] disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-[#ccc]"
          >
            {isSubmitting ? "Creating account..." : "Create account"}
          </button>
        </form>
        </div>
      )}
    </AuthShell>
  );
}
