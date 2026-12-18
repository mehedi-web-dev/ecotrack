"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchPublicServices, type EcoService } from "./services";

export function usePublicServices() {
  const [services, setServices] = useState<EcoService[]>([]);
  const [status, setStatus] = useState<"loading" | "success" | "error">(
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
    const controller = new AbortController();

    async function load() {
      try {
        const items = await fetchPublicServices(controller.signal);
        if (controller.signal.aborted) return;
        setServices(items);
        setStatus("success");
      } catch (err) {
        if (controller.signal.aborted) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load services right now."
        );
        setStatus("error");
      }
    }

    load();

    return () => {
      controller.abort();
    };
  }, [reloadKey]);

  return { services, status, errorMessage, retry };
}
