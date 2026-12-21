import { apiFetch } from "./auth";
import { readApiError, type PaginationMeta } from "./collections";

export interface AppNotification {
  _id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  relatedRequestId?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  notifications: AppNotification[];
  pagination: PaginationMeta;
}

export interface FetchNotificationsParams {
  page?: number;
  limit?: number;
  isRead?: boolean;
}

/**
 * Fetches the authenticated user's notifications with pagination and optional read filter.
 */
export async function fetchNotifications(
  params: FetchNotificationsParams = {}
): Promise<NotificationsResponse> {
  const query = new URLSearchParams();
  if (params.page !== undefined) query.set("page", String(params.page));
  if (params.limit !== undefined) query.set("limit", String(params.limit));
  if (params.isRead !== undefined) query.set("isRead", String(params.isRead));

  const qs = query.toString();
  const response = await apiFetch(`/api/notifications${qs ? `?${qs}` : ""}`);

  if (!response.ok) {
    throw new Error(
      await readApiError(
        response,
        `Failed to load notifications (status ${response.status})`
      )
    );
  }

  const data = (await response.json()) as Partial<NotificationsResponse>;
  return {
    notifications: Array.isArray(data.notifications) ? data.notifications : [],
    pagination: data.pagination ?? {
      total: 0,
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      totalPages: 1,
    },
  };
}

/**
 * Fetches the authenticated user's unread notification count.
 */
export async function fetchUnreadNotificationCount(): Promise<number> {
  const response = await apiFetch("/api/notifications/unread-count");

  if (!response.ok) {
    throw new Error(
      await readApiError(
        response,
        `Failed to load unread notification count (status ${response.status})`
      )
    );
  }

  const data = (await response.json()) as { unreadCount?: unknown };
  return typeof data.unreadCount === "number" ? data.unreadCount : 0;
}

/**
 * Marks a single notification owned by the authenticated user as read.
 */
export async function markNotificationAsRead(
  notificationId: string
): Promise<AppNotification> {
  const response = await apiFetch(`/api/notifications/${notificationId}/read`, {
    method: "PATCH",
  });

  if (!response.ok) {
    throw new Error(
      await readApiError(
        response,
        "Unable to mark notification as read."
      )
    );
  }

  const data = (await response.json()) as { notification?: AppNotification };
  if (!data.notification) {
    throw new Error("Unexpected response when marking notification as read.");
  }
  return data.notification;
}

/**
 * Marks all unread notifications owned by the authenticated user as read.
 */
export async function markAllNotificationsAsRead(): Promise<number> {
  const response = await apiFetch("/api/notifications/read-all", {
    method: "PATCH",
  });

  if (!response.ok) {
    throw new Error(
      await readApiError(
        response,
        "Unable to mark all notifications as read."
      )
    );
  }

  const data = (await response.json()) as { modifiedCount?: unknown };
  return typeof data.modifiedCount === "number" ? data.modifiedCount : 0;
}

/**
 * Resolves the role-appropriate request details route for a notification's relatedRequestId.
 */
export function getNotificationRequestHref(
  role: unknown,
  relatedRequestId?: string | null
): string | null {
  if (!relatedRequestId || typeof relatedRequestId !== "string") {
    return null;
  }

  switch (role) {
    case "admin":
      return `/admin/collections/${relatedRequestId}`;
    case "operator":
      return `/operator/requests/${relatedRequestId}`;
    case "customer":
      return `/dashboard/requests/${relatedRequestId}`;
    default:
      return null;
  }
}
