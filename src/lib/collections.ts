export const COLLECTION_STATUS_LIST = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "ASSIGNED",
  "COLLECTED",
  "COMPLETED",
  "CANCELLED",
] as const;

export type CollectionStatus = (typeof COLLECTION_STATUS_LIST)[number];

export const PAYMENT_STATUS_LIST = ["UNPAID", "PAID"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUS_LIST)[number];

export const CANCELLABLE_COLLECTION_STATUSES = new Set<string>([
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
]);

export const TIMELINE_STEPS: readonly CollectionStatus[] = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "ASSIGNED",
  "COLLECTED",
  "COMPLETED",
];

export interface CollectionItem {
  categoryId: string;
  categoryName: string;
  pricePerKg: number;
  estimatedWeightKg: number;
  estimatedAmount: number;
  actualWeightKg?: number;
  actualAmount?: number;
}

export interface AssignedOperatorInfo {
  id?: string;
  name?: string;
  email?: string;
  phone?: string;
}

export interface CollectionRecord {
  _id: string;
  requestNumber: string;
  customerId: string;
  items: CollectionItem[];
  totalEstimatedWeightKg: number;
  totalActualWeightKg?: number;
  estimatedFee: number;
  finalFee?: number;
  pickupAddress: string;
  serviceArea: string;
  preferredDate: string;
  scheduledDate?: string;
  timeSlot: string;
  instructions?: string;
  collectionNotes?: string;
  recyclingSummary?: string;
  operator?: AssignedOperatorInfo | string;
  operatorName?: string;
  status: CollectionStatus | string;
  paymentStatus: PaymentStatus | string;
  cancellationReason?: string;
  cancelledAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function getStatusBadgeClasses(status: string): string {
  switch (status) {
    case "COMPLETED":
      return "bg-emerald-100 text-emerald-800";
    case "COLLECTED":
    case "ASSIGNED":
    case "SCHEDULED":
      return "bg-teal-100 text-teal-800";
    case "APPROVED":
      return "bg-sky-100 text-sky-800";
    case "CANCELLED":
      return "bg-red-100 text-red-700";
    case "REQUESTED":
    default:
      return "bg-amber-100 text-amber-800";
  }
}

export function getPaymentBadgeClasses(paymentStatus: string): string {
  return paymentStatus === "PAID"
    ? "bg-emerald-100 text-emerald-800"
    : "bg-zinc-100 text-zinc-700";
}

export function formatDate(value?: string): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export async function readApiError(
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
    // Ignore parse error
  }
  return fallback;
}
