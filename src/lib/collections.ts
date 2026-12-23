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

export const RECYCLING_STATUS_LIST = ["PENDING", "PROCESSED"] as const;
export type RecyclingStatus = (typeof RECYCLING_STATUS_LIST)[number];

export const RECYCLING_ELIGIBLE_STATUSES = new Set<string>([
  "COLLECTED",
  "COMPLETED",
]);

export const RECYCLING_WEIGHT_TOLERANCE = 0.01;

export const CANCELLABLE_COLLECTION_STATUSES = new Set<string>([
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
]);

export const SCHEDULABLE_COLLECTION_STATUSES = new Set<string>([
  "APPROVED",
  "ASSIGNED",
  "SCHEDULED",
]);

export const RECORDABLE_COLLECTION_STATUSES = new Set<string>([
  "ASSIGNED",
  "SCHEDULED",
]);

export const ADMIN_REJECTABLE_STATUSES = new Set<string>([
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "ASSIGNED",
]);

export const ADMIN_ASSIGNABLE_STATUSES = new Set<string>([
  "APPROVED",
  "ASSIGNED",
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
  finalAmount?: number;
  recyclableWeightKg?: number;
  nonRecyclableWeightKg?: number;
  processingStatus?: RecyclingStatus | string;
  processingNotes?: string;
  processedAt?: string | null;
  processedBy?: string | null;
}

export interface RecyclingSummary {
  recyclingStatus: RecyclingStatus | string;
  totalItemsCount: number;
  processedItemsCount: number;
  totalCollectedWeightKg: number;
  totalRecyclableWeightKg: number;
  totalNonRecyclableWeightKg: number;
  recyclableRatePercent: number;
}

export interface CustomerRecyclingItem {
  categoryId: string;
  categoryName: string;
  actualWeightKg: number;
  recyclableWeightKg: number;
  nonRecyclableWeightKg: number;
  processingStatus: RecyclingStatus | string;
  processingNotes?: string;
  processedAt?: string | null;
}

export interface CustomerRecyclingResponse {
  requestId: string;
  requestNumber: string;
  status: CollectionStatus | string;
  recyclingSummary: RecyclingSummary;
  items: CustomerRecyclingItem[];
}

export interface OperatorCollectionCustomer {
  id: string;
  name?: string;
  email?: string;
}

export interface AdminOperator {
  id: string;
  name?: string;
  email: string;
  phone?: string | null;
  role: string;
  isActive?: boolean;
  status?: string;
}

export interface CategoryBreakdownItem {
  categoryName: string;
  collectedWeightKg: number;
  recyclableWeightKg: number;
  nonRecyclableWeightKg: number;
  itemsCount: number;
}

export interface ServiceAreaBreakdownItem {
  serviceArea: string;
  totalRequests: number;
  collectedRequests: number;
  collectedWeightKg: number;
  paidRevenue: number;
}

export interface AdminPaymentStats {
  paidRequests: number;
  unpaidRequests: number;
  totalPaidRevenue: number;
  totalPaymentTransactions: number;
}

export interface OperatorMonthlyTrend {
  month: string;
  totalRequests: number;
  completedRequests: number;
  collectedWeightKg: number;
}

export interface OperatorStats {
  totalRequests: number;
  pendingPickups: number;
  assignedRequests?: number;
  scheduledRequests?: number;
  collectedRequests: number;
  completedRequests: number;
  cancelledRequests: number;
  totalEstimatedWeightKg: number;
  totalCollectedWeightKg?: number;
  totalRecyclableWeightKg?: number;
  totalNonRecyclableWeightKg?: number;
  statusBreakdown: Record<CollectionStatus, number>;
  categoryBreakdown?: CategoryBreakdownItem[];
  monthlyTrends?: OperatorMonthlyTrend[];
}

export interface CustomerStats {
  totalRequests: number;
  pendingRequests: number;
  scheduledPickups: number;
  activeRequests: number;
  completedRequests: number;
  completedCollections?: number;
  cancelledRequests: number;
  unpaidRequests: number;
  totalEstimatedWeightKg: number;
  totalCollectedWeightKg: number;
  totalEstimatedFee: number;
  totalAmountPaid: number;
  statusBreakdown: Record<CollectionStatus, number>;
  recentRequests?: CollectionRecord[];
}

export interface AdminMonthlyTrend {
  month: string;
  totalRequests: number;
  completedRequests: number;
  cancelledRequests: number;
  estimatedWeightKg: number;
  collectedWeightKg: number;
  estimatedRevenue: number;
  collectedRevenue: number;
  paidRevenue: number;
}

export interface AdminDashboardStats {
  totalCustomers: number;
  totalOperators: number;
  totalRequests: number;
  pendingRequests: number;
  approvedRequests: number;
  assignedRequests: number;
  scheduledRequests: number;
  collectedRequests: number;
  completedRequests: number;
  cancelledRequests: number;
  totalEstimatedWeightKg: number;
  totalCollectedWeightKg: number;
  totalRecyclableWeightKg: number;
  totalNonRecyclableWeightKg: number;
  overallRecyclableRate: number;
  totalEstimatedRevenue: number;
  totalCollectedRevenue: number;
  totalPaidRevenue: number;
  paidRequests: number;
  unpaidRequests: number;
  paymentStats?: AdminPaymentStats;
  totalCategories: number;
  activeCategories: number;
  totalServiceAreas: number;
  activeServiceAreas: number;
  statusBreakdown: Record<CollectionStatus, number>;
  categoryBreakdown?: CategoryBreakdownItem[];
  serviceAreaBreakdown?: ServiceAreaBreakdownItem[];
  recyclingPerformance?: AdminRecyclingPerformance;
  recentRequests: CollectionRecord[];
  monthlyTrends: AdminMonthlyTrend[];
}

export interface AdminRecyclingPerformance {
  totalEligibleRequests: number;
  processedRequests: number;
  pendingRequests: number;
  completionRatePercent: number;
  totalItems: number;
  processedItems: number;
  pendingItems: number;
  totalCollectedWeightKg: number;
  totalRecyclableWeightKg: number;
  totalNonRecyclableWeightKg: number;
  recyclableRatePercent: number;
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
  finalWeightKg?: number;
  estimatedFee: number;
  finalFee?: number;
  pickupAddress: string;
  serviceArea: string;
  preferredDate: string;
  scheduledDate?: string;
  timeSlot: string;
  scheduledTimeSlot?: string;
  scheduleNotes?: string;
  instructions?: string;
  collectionNotes?: string;
  proofUrl?: string;
  recyclingSummary?: RecyclingSummary | string;
  recyclingStatus?: RecyclingStatus | string;
  totalRecyclableWeightKg?: number;
  totalNonRecyclableWeightKg?: number;
  collectedAt?: string;
  customer?: OperatorCollectionCustomer | null;
  assignedOperator?: OperatorCollectionCustomer | null;
  assignedOperatorId?: string;
  operator?: AssignedOperatorInfo | string;
  operatorName?: string;
  status: CollectionStatus | string;
  paymentStatus: PaymentStatus | string;
  cancellationReason?: string;
  rejectionReason?: string;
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

export interface PaymentRecord {
  _id: string;
  collectionId: string;
  requestNumber: string;
  customerId: string;
  stripeSessionId?: string;
  amount: number;
  amountCents?: number;
  currency: string;
  status: PaymentStatus | string;
  paidAt?: string;
  createdAt: string;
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

export function getRecyclingBadgeClasses(status?: string): string {
  return status === "PROCESSED"
    ? "bg-emerald-100 text-emerald-800"
    : "bg-amber-100 text-amber-800";
}

export interface WeightBreakdownValidation {
  valid: boolean;
  recyclableWeightKg?: number;
  nonRecyclableWeightKg?: number;
  enteredTotal: number;
  remainingKg: number;
  error?: string;
}

export function validateRecyclingWeightBreakdown(
  actualWeightKg: number,
  recyclableRaw: string,
  nonRecyclableRaw: string
): WeightBreakdownValidation {
  const recTrim = recyclableRaw.trim();
  const nonRecTrim = nonRecyclableRaw.trim();

  const recParsed = recTrim === "" ? Number.NaN : Number(recTrim);
  const nonRecParsed = nonRecTrim === "" ? Number.NaN : Number(nonRecTrim);

  const safeRec = Number.isFinite(recParsed) ? recParsed : 0;
  const safeNonRec = Number.isFinite(nonRecParsed) ? nonRecParsed : 0;
  const enteredTotal = Number((safeRec + safeNonRec).toFixed(2));
  const remainingKg = Number((actualWeightKg - (safeRec + safeNonRec)).toFixed(2));

  if (recTrim === "" || nonRecTrim === "") {
    return {
      valid: false,
      enteredTotal,
      remainingKg,
      error: "Enter both recyclable and non-recyclable weights.",
    };
  }

  if (!Number.isFinite(recParsed) || !Number.isFinite(nonRecParsed)) {
    return {
      valid: false,
      enteredTotal,
      remainingKg,
      error: "Recyclable and non-recyclable weights must be valid numbers.",
    };
  }

  if (recParsed < 0 || nonRecParsed < 0) {
    return {
      valid: false,
      enteredTotal,
      remainingKg,
      error: "Weights must be non-negative (0 or greater).",
    };
  }

  if (
    Math.abs(recParsed + nonRecParsed - actualWeightKg) >
    RECYCLING_WEIGHT_TOLERANCE
  ) {
    return {
      valid: false,
      enteredTotal,
      remainingKg,
      error: `Recyclable + non-recyclable (${enteredTotal.toFixed(2)} kg) must equal actual collected weight (${actualWeightKg.toFixed(2)} kg).`,
    };
  }

  return {
    valid: true,
    recyclableWeightKg: Number(recParsed.toFixed(2)),
    nonRecyclableWeightKg: Number(nonRecParsed.toFixed(2)),
    enteredTotal,
    remainingKg,
  };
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
