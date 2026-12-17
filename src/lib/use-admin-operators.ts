"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "./auth";
import { readApiError, type AdminOperator } from "./collections";

export function useAdminOperators() {
  const [operators, setOperators] = useState<AdminOperator[]>([]);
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

  useEffect(() => {
    let active = true;

    async function loadOperators() {
      try {
        const response = await apiFetch("/api/admin/operators?limit=100");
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
        };
        if (!active) return;

        setOperators(Array.isArray(data.operators) ? data.operators : []);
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
  }, [reloadKey]);

  return { operators, status, errorMessage, retry };
}
