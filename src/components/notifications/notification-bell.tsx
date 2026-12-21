"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { formatDate } from "@/lib/collections";
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  getNotificationRequestHref,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type AppNotification,
} from "@/lib/notifications";

const POLL_INTERVAL_MS = 30_000;

export function NotificationBell() {
  const { data: session } = useSession();
  const userRole = session?.user?.role;

  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  const loadDropdownNotifications = useCallback(async () => {
    setLoadState("loading");
    setErrorMessage("");
    try {
      const [listRes, count] = await Promise.all([
        fetchNotifications({ page: 1, limit: 8 }),
        fetchUnreadNotificationCount(),
      ]);
      setNotifications(listRes.notifications);
      setUnreadCount(count);
      setLoadState("ready");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to load notifications."
      );
      setLoadState("error");
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function pollUnread() {
      try {
        const count = await fetchUnreadNotificationCount();
        if (active) setUnreadCount(count);
      } catch {
        // Keep previous count silently during background polling
      }
    }

    void pollUnread();
    const timer = window.setInterval(() => {
      void pollUnread();
    }, POLL_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  function handleToggle() {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    setActionMessage("");
    if (nextOpen) {
      void loadDropdownNotifications();
    }
  }

  async function handleMarkRead(notificationId: string) {
    if (busyId) return;
    setBusyId(notificationId);
    setActionMessage("");
    try {
      await markNotificationAsRead(notificationId);
      await loadDropdownNotifications();
      setActionMessage("Notification marked as read.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to mark as read."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkAllRead() {
    if (isMarkingAll || unreadCount === 0) return;
    setIsMarkingAll(true);
    setActionMessage("");
    try {
      await markAllNotificationsAsRead();
      await loadDropdownNotifications();
      setActionMessage("All notifications marked as read.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to mark all as read."
      );
    } finally {
      setIsMarkingAll(false);
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-label="Notifications"
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200 bg-white text-zinc-700 transition-colors hover:bg-emerald-50 hover:text-emerald-800"
      >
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
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>

        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>

      {isOpen ? (
        <div
          role="region"
          aria-label="Recent notifications"
          className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-xl sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">
                Notifications
              </h2>
              <p className="text-[11px] text-zinc-500">
                {unreadCount} unread
              </p>
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 ? (
                <button
                  type="button"
                  disabled={isMarkingAll}
                  onClick={handleMarkAllRead}
                  className="text-xs font-semibold text-emerald-700 hover:underline disabled:opacity-50"
                >
                  {isMarkingAll ? "Marking..." : "Mark all read"}
                </button>
              ) : null}
              <Link
                href="/notifications"
                onClick={() => setIsOpen(false)}
                className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                View all
              </Link>
            </div>
          </div>

          {actionMessage ? (
            <div className="border-b border-emerald-100 bg-emerald-50/70 px-4 py-2 text-xs text-emerald-800">
              {actionMessage}
            </div>
          ) : null}

          <div className="max-h-96 overflow-y-auto">
            {loadState === "loading" ? (
              <div className="space-y-2 p-4">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-16 animate-pulse rounded-xl bg-emerald-50/60"
                  />
                ))}
              </div>
            ) : loadState === "error" ? (
              <div className="p-6 text-center text-xs">
                <p className="font-medium text-zinc-800">{errorMessage}</p>
                <button
                  type="button"
                  onClick={() => void loadDropdownNotifications()}
                  className="mt-3 inline-flex h-8 items-center rounded-full bg-emerald-600 px-4 font-semibold text-white hover:bg-emerald-700"
                >
                  Retry
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-zinc-800">
                  No notifications yet
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Updates about your requests and collections will appear here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-zinc-100">
                {notifications.map((item) => {
                  const href = getNotificationRequestHref(
                    userRole,
                    item.relatedRequestId
                  );
                  const isBusy = busyId === item._id;

                  return (
                    <li
                      key={item._id}
                      className={`p-4 transition-colors ${
                        item.isRead ? "bg-white" : "bg-emerald-50/40"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            {!item.isRead ? (
                              <span
                                className="h-2 w-2 shrink-0 rounded-full bg-emerald-600"
                                aria-label="Unread"
                              />
                            ) : null}
                            <p className="truncate text-xs font-semibold text-zinc-900">
                              {item.title}
                            </p>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                            {item.message}
                          </p>
                          <p className="mt-1.5 text-[11px] text-zinc-400">
                            {formatDate(item.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center gap-3 text-xs">
                        {href ? (
                          <Link
                            href={href}
                            onClick={() => setIsOpen(false)}
                            className="font-semibold text-emerald-700 hover:underline"
                          >
                            View request &rarr;
                          </Link>
                        ) : null}
                        {!item.isRead ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleMarkRead(item._id)}
                            className="font-medium text-zinc-600 hover:text-zinc-900 disabled:opacity-50"
                          >
                            {isBusy ? "Saving..." : "Mark as read"}
                          </button>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
