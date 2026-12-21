"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { OperatorShell } from "@/components/operator/operator-shell";
import { useSession } from "@/lib/auth-client";
import { formatDate, type PaginationMeta } from "@/lib/collections";
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  getNotificationRequestHref,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type AppNotification,
} from "@/lib/notifications";

const PAGE_LIMIT = 15;
const POLL_INTERVAL_MS = 30_000;

export default function NotificationsPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user;

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 1,
  });

  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [page, setPage] = useState(1);

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  useEffect(() => {
    if (!isPending && !user) {
      router.replace("/unauthorized");
    }
  }, [isPending, user, router]);

  const loadData = useCallback(
    async (showLoading = false) => {
      if (!user) return;
      if (showLoading) {
        setLoadState("loading");
      }
      setErrorMessage("");

      try {
        const isReadParam =
          filter === "unread" ? false : filter === "read" ? true : undefined;

        const [listRes, count] = await Promise.all([
          fetchNotifications({
            page,
            limit: PAGE_LIMIT,
            isRead: isReadParam,
          }),
          fetchUnreadNotificationCount(),
        ]);

        setNotifications(listRes.notifications);
        setPagination(listRes.pagination);
        setUnreadCount(count);
        setLoadState("ready");
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load notifications."
        );
        setLoadState("error");
      }
    },
    [user, filter, page]
  );

  useEffect(() => {
    if (!user) return;
    let active = true;

    async function fetchInitialAndPoll() {
      try {
        const isReadParam =
          filter === "unread" ? false : filter === "read" ? true : undefined;

        const [listRes, count] = await Promise.all([
          fetchNotifications({
            page,
            limit: PAGE_LIMIT,
            isRead: isReadParam,
          }),
          fetchUnreadNotificationCount(),
        ]);

        if (!active) return;
        setNotifications(listRes.notifications);
        setPagination(listRes.pagination);
        setUnreadCount(count);
        setLoadState("ready");
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load notifications."
        );
        setLoadState("error");
      }
    }

    void fetchInitialAndPoll();

    const timer = window.setInterval(() => {
      void fetchInitialAndPoll();
    }, POLL_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user, filter, page]);

  async function handleMarkRead(notificationId: string) {
    if (busyId) return;
    setBusyId(notificationId);
    setBanner(null);

    try {
      await markNotificationAsRead(notificationId);
      await loadData(false);
      setBanner({
        type: "success",
        message: "Notification marked as read.",
      });
    } catch (err) {
      setBanner({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Unable to mark notification as read.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkAllRead() {
    if (isMarkingAll || unreadCount === 0) return;
    setIsMarkingAll(true);
    setBanner(null);

    try {
      const modifiedCount = await markAllNotificationsAsRead();
      await loadData(false);
      setBanner({
        type: "success",
        message:
          modifiedCount > 0
            ? `Marked ${modifiedCount} notifications as read.`
            : "All notifications are already read.",
      });
    } catch (err) {
      setBanner({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Unable to mark all notifications as read.",
      });
    } finally {
      setIsMarkingAll(false);
    }
  }

  if (isPending || !user) {
    return (
      <div className="flex min-h-screen flex-1 items-center justify-center bg-emerald-50/30 px-4 font-sans text-zinc-900">
        <div className="flex flex-col items-center gap-3 text-center">
          <div
            className="h-7 w-7 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-zinc-600">
            Loading notifications...
          </p>
        </div>
      </div>
    );
  }

  const content = (
    <div className="space-y-6">
      {/* Toolbar */}
      <section className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "unread", "read"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setPage(1);
                setFilter(tab);
              }}
              className={`inline-flex h-9 items-center rounded-full px-4 text-xs font-semibold capitalize transition-colors ${
                filter === tab
                  ? "bg-emerald-600 text-white"
                  : "border border-zinc-200 bg-white text-zinc-700 hover:bg-emerald-50"
              }`}
            >
              {tab}
              {tab === "unread" ? ` (${unreadCount})` : ""}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={isMarkingAll || unreadCount === 0}
          onClick={() => void handleMarkAllRead()}
          className="inline-flex h-9 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 px-4 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isMarkingAll ? "Marking all..." : "Mark All as Read"}
        </button>
      </section>

      {banner ? (
        <div
          role="alert"
          className={`rounded-2xl border px-4 py-3 text-sm ${
            banner.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {banner.message}
        </div>
      ) : null}

      {loadState === "loading" ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-2xl border border-emerald-100 bg-white"
            />
          ))}
        </div>
      ) : loadState === "error" ? (
        <div
          role="alert"
          className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center"
        >
          <h2 className="text-base font-semibold text-zinc-900">
            Unable to load notifications
          </h2>
          <p className="mt-1.5 text-sm text-zinc-600">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadData(true)}
            className="mt-4 inline-flex h-10 items-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Retry
          </button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-10 text-center">
          <h2 className="text-base font-semibold text-zinc-900">
            {filter === "unread"
              ? "No unread notifications"
              : filter === "read"
                ? "No read notifications"
                : "No notifications yet"}
          </h2>
          <p className="mt-1.5 text-sm text-zinc-600">
            Status updates for collection requests, schedules, pickups, and
            payments will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-xs">
            {notifications.map((item) => {
              const href = getNotificationRequestHref(
                user.role,
                item.relatedRequestId
              );
              const isBusy = busyId === item._id;

              return (
                <li
                  key={item._id}
                  className={`flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center ${
                    item.isRead ? "bg-white" : "bg-emerald-50/35"
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.isRead ? (
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                      ) : null}
                      <h2 className="text-sm font-semibold text-zinc-900">
                        {item.title}
                      </h2>
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-600">
                        {item.isRead ? "Read" : "Unread"}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-600">{item.message}</p>
                    <p className="text-xs text-zinc-400">
                      {formatDate(item.createdAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {href ? (
                      <Link
                        href={href}
                        className="inline-flex h-9 items-center rounded-full border border-emerald-200 bg-white px-4 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                      >
                        View Request
                      </Link>
                    ) : null}
                    {!item.isRead ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleMarkRead(item._id)}
                        className="inline-flex h-9 items-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {isBusy ? "Saving..." : "Mark as Read"}
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>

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
                </span>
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
    </div>
  );

  if (user.role === "admin") {
    return (
      <AdminShell
        title="Notifications"
        subtitle="Review platform alerts and request activity updates."
      >
        {content}
      </AdminShell>
    );
  }

  if (user.role === "operator") {
    return (
      <OperatorShell
        title="Notifications"
        subtitle="Stay updated on newly assigned pickups and recycling updates."
      >
        {content}
      </OperatorShell>
    );
  }

  return (
    <DashboardShell
      title="Notifications"
      subtitle="Stay updated on your pickup requests, schedules, and payments."
    >
      {content}
    </DashboardShell>
  );
}
