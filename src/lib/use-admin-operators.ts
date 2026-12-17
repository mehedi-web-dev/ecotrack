"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "./auth";
import {
  readApiError,
  type AdminOperator,
  type PaginationMeta,
} from "./collections";

interface UseAdminOperatorsOptions {
  search?: string;
  page?: number;
  limit?: number;
}

export function useAdminOperators(options: UseAdminOperatorsOptions = {}) {
  const search = options.search ?? "";
  const page = options.page ?? 1;
  const limit = options.limit ?? 100;

  const [operators, setOperators] = useState<AdminOperator[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page,
    limit,
    totalPages: 1,
  });
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => {
    setStatus("loading");
    setErrorMessage("");
    setReloadKey((prev) => prev + 1);
  }, []);

  const refresh = useCallback(() => {
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadOperators() {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (search.trim()) {
        params.set("search", search.trim());
      }

      try {
        const response = await apiFetch(
          `/api/admin/operators?${params.toString()}`
        );
        if (!active) return;

        if (!response.ok) {
          throw new Error(
            await readApiError(
              response,
              `Failed to load operators (status ${response.status})`
            )
          );
        }

        const data = (await response.json()) as {
          operators?: AdminOperator[];
          pagination?: PaginationMeta;
        };
        if (!active) return;

        setOperators(Array.isArray(data.operators) ? data.operators : []);
        if (data.pagination) {
          setPagination(data.pagination);
        }
        setStatus("ready");
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Unable to load operators."
        );
        setStatus("error");
      }
    }

    loadOperators();

    return () => {
      active = false;
    };
  }, [search, page, limit, reloadKey]);

  return { operators, pagination, status, errorMessage, retry, refresh };
}
