import { env } from "./env";

export interface WasteCategory {
  id: string;
  name: string;
  description: string;
  image?: string;
  examples: string[];
  unit?: string;
  pointsPerUnit?: number;
  pricePerKg?: number;
}

interface RawCategory {
  _id?: unknown;
  id?: unknown;
  name?: unknown;
  title?: unknown;
  description?: unknown;
  image?: unknown;
  imageUrl?: unknown;
  examples?: unknown;
  acceptedExamples?: unknown;
  acceptedWaste?: unknown;
  acceptedItems?: unknown;
  items?: unknown;
  unit?: unknown;
  pointsPerUnit?: unknown;
  pricePerKg?: unknown;
  ratePerUnit?: unknown;
  price?: unknown;
  isActive?: unknown;
  active?: unknown;
}

function parseExamples(record: RawCategory): string[] {
  const candidates = [
    record.examples,
    record.acceptedExamples,
    record.acceptedWaste,
    record.acceptedItems,
    record.items,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean);
    }
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }

  return [];
}

function parseOptionalNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

/**
 * Normalizes backend category payloads into typed WasteCategory items,
 * filtering out explicitly inactive entries when status flags are present.
 */
export function normalizeCategories(payload: unknown): WasteCategory[] {
  const rawList = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object"
      ? ((payload as { categories?: unknown; data?: unknown }).categories ??
        (payload as { data?: unknown }).data)
      : null;

  if (!Array.isArray(rawList)) {
    return [];
  }

  return rawList
    .map((item, index): WasteCategory | null => {
      if (!item || typeof item !== "object") return null;
      const record = item as RawCategory;

      if (record.isActive === false || record.active === false) {
        return null;
      }

      const name =
        typeof record.name === "string"
          ? record.name.trim()
          : typeof record.title === "string"
            ? record.title.trim()
            : "";
      if (!name) return null;

      const id =
        typeof record.id === "string"
          ? record.id
          : typeof record._id === "string"
            ? record._id
            : `${name}-${index}`;

      const description =
        typeof record.description === "string" && record.description.trim()
          ? record.description.trim()
          : "Verified collection and responsible recycling stream.";

      const image =
        typeof record.image === "string" && record.image.trim()
          ? record.image.trim()
          : typeof record.imageUrl === "string" && record.imageUrl.trim()
            ? record.imageUrl.trim()
            : undefined;

      const unit =
        typeof record.unit === "string" && record.unit.trim()
          ? record.unit.trim()
          : undefined;

      const pointsPerUnit = parseOptionalNumber(record.pointsPerUnit);
      const pricePerKg =
        parseOptionalNumber(record.pricePerKg) ??
        parseOptionalNumber(record.ratePerUnit) ??
        parseOptionalNumber(record.price);

      return {
        id,
        name,
        description,
        image,
        examples: parseExamples(record),
        unit,
        pointsPerUnit,
        pricePerKg,
      };
    })
    .filter((cat): cat is WasteCategory => cat !== null);
}

/**
 * Fetches active waste categories from GET /api/categories.
 */
export async function fetchCategories(
  signal?: AbortSignal
): Promise<WasteCategory[]> {
  const response = await fetch(`${env.apiUrl}/api/categories`, {
    method: "GET",
    credentials: "include",
    signal,
  });

  if (!response.ok) {
    throw new Error(`Categories service returned status ${response.status}`);
  }

  const payload: unknown = await response.json();
  return normalizeCategories(payload);
}
