import { env } from "./env";

export interface EcoService {
  _id: string;
  name: string;
  slug?: string;
  description: string;
  image?: string;
  highlights: string[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface RawService {
  _id?: unknown;
  id?: unknown;
  name?: unknown;
  slug?: unknown;
  description?: unknown;
  image?: unknown;
  highlights?: unknown;
  isActive?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

/**
 * Normalizes backend service payloads into typed EcoService records.
 */
export function normalizeServices(
  payload: unknown,
  activeOnly = false
): EcoService[] {
  const rawList = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object"
      ? ((payload as { services?: unknown; data?: unknown }).services ??
        (payload as { data?: unknown }).data)
      : null;

  if (!Array.isArray(rawList)) {
    return [];
  }

  return rawList
    .map((item, index): EcoService | null => {
      if (!item || typeof item !== "object") return null;
      const record = item as RawService;

      const isActive = record.isActive !== false;
      if (activeOnly && !isActive) {
        return null;
      }

      const name = typeof record.name === "string" ? record.name.trim() : "";
      if (!name) return null;

      const _id =
        typeof record._id === "string"
          ? record._id
          : typeof record.id === "string"
            ? record.id
            : `${name}-${index}`;

      const description =
        typeof record.description === "string" ? record.description.trim() : "";

      const image =
        typeof record.image === "string" && record.image.trim()
          ? record.image.trim()
          : undefined;

      const highlights = Array.isArray(record.highlights)
        ? record.highlights
            .filter((h): h is string => typeof h === "string")
            .map((h) => h.trim())
            .filter(Boolean)
        : [];

      return {
        _id,
        name,
        slug: typeof record.slug === "string" ? record.slug : undefined,
        description,
        image,
        highlights,
        isActive,
        createdAt:
          typeof record.createdAt === "string" ? record.createdAt : undefined,
        updatedAt:
          typeof record.updatedAt === "string" ? record.updatedAt : undefined,
      };
    })
    .filter((svc): svc is EcoService => svc !== null);
}

/**
 * Fetches active services from GET /api/services.
 */
export async function fetchPublicServices(
  signal?: AbortSignal
): Promise<EcoService[]> {
  const response = await fetch(`${env.apiUrl}/api/services`, {
    method: "GET",
    credentials: "include",
    signal,
  });

  if (!response.ok) {
    throw new Error(`Services endpoint returned status ${response.status}`);
  }

  const payload: unknown = await response.json();
  return normalizeServices(payload, true);
}
