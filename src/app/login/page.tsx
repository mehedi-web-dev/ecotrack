"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { getSession, signIn, useSession } from "@/lib/auth-client";
import { getRoleRedirectPath } from "@/lib/auth-roles";

function formatOAuthError(errorCode: string): string {
  if (errorCode === "session_not_found") {
    return "Google sign-in completed, but your session cookie could not be read. Please ensure third-party cookies are enabled for this site or sign in with email and password.";
  }
  return `Authentication failed (${errorCode}). Please try again.`;
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending } = useSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState(() => {
    const err = searchParams.get("error");
    return err ? formatOAuthError(err) : "";
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isPending && session?.user) {
      router.replace(getRoleRedirectPath(session.user.role));
    }
  }, [isPending, session, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage("Please enter both your email and password.");
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const { data, error } = await signIn.email({
        email: trimmedEmail,
        password,
      });

      if (error) {
        setErrorMessage(error.message || "Invalid email or password.");
        setIsSubmitting(false);
        return;
      }

      const userFromSignIn = data?.user as { role?: unknown } | undefined;
      if (userFromSignIn?.role) {
        router.replace(getRoleRedirectPath(userFromSignIn.role));
        return;
      }

      const sessionResult = await getSession();
      const role = sessionResult.data?.user?.role;
      router.replace(getRoleRedirectPath(role));
    } catch {
      setErrorMessage("Unable to sign in right now. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your EcoTrack account"
      footerPrompt="Don't have an account?"
      footerLinkText="Create one"
      footerHref="/register"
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
              htmlFor="login-email"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Email
            </label>
            <input
              id="login-email"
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
              htmlFor="login-password"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Password
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-11 w-full rounded-xl border border-black/[.12] bg-transparent px-3.5 text-sm text-zinc-950 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-950 dark:border-white/[.16] dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-11 w-full items-center justify-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-[#383838] disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-[#ccc]"
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
        </div>
      )}
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-1 items-center justify-center bg-emerald-50/30 px-4 font-sans text-zinc-900">
          <div className="flex flex-col items-center gap-3 text-center">
            <div
              className="h-7 w-7 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
              aria-hidden="true"
            />
            <p className="text-sm text-zinc-600">Loading sign-in...</p>
          </div>
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
