"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { signOutAndClear } from "@/lib/auth";
import { RecyclingChatbot } from "@/components/chatbot/recycling-chatbot";
import { NotificationBell } from "@/components/notifications/notification-bell";

interface AdminShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

const ADMIN_LINKS = [
  { label: "Overview", href: "/admin/dashboard" },
  { label: "Collection Requests", href: "/admin/collections" },
  { label: "Recycling", href: "/admin/recycling" },
  { label: "Operators", href: "/admin/operators" },
  { label: "Services", href: "/admin/services" },
  { label: "Categories", href: "/admin/categories" },
  { label: "Service Areas", href: "/admin/areas" },
  { label: "Notifications", href: "/notifications" },
  { label: "Profile", href: "/admin/profile" },
] as const;

export function AdminShell({ title, subtitle, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const user = session?.user;
  const userInitial =
    user?.name?.trim().charAt(0).toUpperCase() ||
    user?.email?.trim().charAt(0).toUpperCase() ||
    "A";

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await signOutAndClear();
      router.replace("/login");
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-emerald-50/30 font-sans text-zinc-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-emerald-100 bg-white p-5 lg:flex">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 px-2 text-lg font-bold tracking-tight text-zinc-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
            </span>
            <span>
              Eco<span className="text-emerald-600">Track</span>
            </span>
          </Link>

          <p className="mt-6 px-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Admin Console
          </p>

          <nav aria-label="Admin dashboard" className="mt-2 space-y-1">
            {ADMIN_LINKS.map((item) => {
              const active =
                item.href === "/admin/dashboard"
                  ? pathname === "/admin/dashboard"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-zinc-700 hover:bg-emerald-50 hover:text-emerald-800"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-6 border-t border-zinc-100 pt-4">
            <Link
              href="/"
              className="flex items-center rounded-xl px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              Back to Home
            </Link>
            <Link
              href="/waste-categories"
              className="mt-1 flex items-center rounded-xl px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              Public Categories
            </Link>
          </div>
        </div>

        <div className="space-y-3 border-t border-zinc-100 pt-4">
          <div className="flex items-center gap-3 rounded-xl bg-emerald-50/70 p-3">
            {user?.image ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={user.image}
                alt={user.name || "Administrator"}
                className="h-9 w-9 shrink-0 rounded-full border border-emerald-200 object-cover"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
                {userInitial}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-zinc-900">
                {user?.name || "Administrator"}
              </p>
              <p className="truncate text-xs text-zinc-500">{user?.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="flex h-10 w-full items-center justify-center rounded-full border border-red-200 bg-white px-4 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
          >
            {isLoggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-40 border-b border-emerald-100 bg-white/95 backdrop-blur-md lg:hidden">
          <div className="flex h-16 items-center justify-between px-4 sm:px-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-zinc-900"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                  <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                </svg>
              </span>
              <span>
                Eco<span className="text-emerald-600">Track</span>
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              aria-label="Toggle admin navigation"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 text-zinc-700 hover:bg-emerald-50"
            >
              {mobileNavOpen ? (
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              ) : (
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              )}
            </button>
          </div>

          {mobileNavOpen ? (
            <div className="border-t border-emerald-100 bg-white px-4 pb-4 pt-3">
              <nav aria-label="Mobile admin" className="space-y-1">
                {ADMIN_LINKS.map((item) => {
                  const active =
                    item.href === "/admin/dashboard"
                      ? pathname === "/admin/dashboard"
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileNavOpen(false)}
                      className={`block rounded-xl px-3 py-2.5 text-sm font-medium ${
                        active
                          ? "bg-emerald-600 text-white"
                          : "text-zinc-700 hover:bg-emerald-50"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
                <Link
                  href="/"
                  onClick={() => setMobileNavOpen(false)}
                  className="block rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100"
                >
                  Back to Home
                </Link>
              </nav>

              <div className="mt-4 border-t border-zinc-100 pt-3">
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="flex h-10 w-full items-center justify-center rounded-full border border-red-200 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
                >
                  {isLoggingOut ? "Logging out..." : "Logout"}
                </button>
              </div>
            </div>
          ) : null}
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-10">
          <div className="mx-auto max-w-6xl">
            <div className="mb-8 flex flex-col justify-between gap-4 border-b border-emerald-100 pb-6 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
                  {title}
                </h1>
                <p className="mt-1 text-sm text-zinc-600">{subtitle}</p>
              </div>

              <div className="flex items-center gap-3">
                <NotificationBell />
                <span className="inline-flex w-fit items-center rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-semibold capitalize text-emerald-700 ring-1 ring-emerald-200">
                  {user?.role || "admin"} console
                </span>
              </div>
            </div>

            {children}
          </div>
        </main>
      </div>
      <RecyclingChatbot />
    </div>
  );
}
