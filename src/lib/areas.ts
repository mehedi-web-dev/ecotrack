import { env } from "./env";

export interface ServiceArea {
  id: string;
  name: string;
  city: string;
  zone?: string;
}

interface RawArea {
  _id?: unknown;
  id?: unknown;
  name?: unknown;
  city?: unknown;
  zone?: unknown;
  isActive?: unknown;
}

/**
 * Normalizes backend service area payloads into typed ServiceArea items.
 */
export function normalizeAreas(payload: unknown): ServiceArea[] {
  const rawList = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object"
      ? ((payload as { areas?: unknown; data?: unknown }).areas ??
        (payload as { data?: unknown }).data)
      : null;

  if (!Array.isArray(rawList)) {
    return [];
  }

  return rawList
    .map((item, index): ServiceArea | null => {
      if (!item || typeof item !== "object") return null;
      const record = item as RawArea;

      if (record.isActive === false) return null;

      const name = typeof record.name === "string" ? record.name.trim() : "";
      if (!name) return null;

      const id =
        typeof record.id === "string"
          ? record.id
          : typeof record._id === "string"
            ? record._id
            : `${name}-${index}`;

      const city = typeof record.city === "string" ? record.city.trim() : "";
      const zone =
        typeof record.zone === "string" && record.zone.trim()
          ? record.zone.trim()
          : undefined;

      return { id, name, city, zone };
    })
    .filter((area): area is ServiceArea => area !== null);
}

/**
 * Fetches active service areas from GET /api/areas.
 */
export async function fetchAreas(
  signal?: AbortSignal
): Promise<ServiceArea[]> {
  const response = await fetch(`${env.apiUrl}/api/areas`, {
    method: "GET",
    credentials: "include",
    signal,
  });

  if (!response.ok) {
    throw new Error(`Service areas endpoint returned status ${response.status}`);
  }

  const payload: unknown = await response.json();
  return normalizeAreas(payload);
}
