"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchCategories, type WasteCategory } from "./categories";

export type CategoriesStatus = "loading" | "success" | "error";

export function useCategories() {
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [status, setStatus] = useState<CategoriesStatus>("loading");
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
        const items = await fetchCategories(controller.signal);
        if (controller.signal.aborted) return;
        setCategories(items);
        setStatus("success");
      } catch (err) {
        if (controller.signal.aborted) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load waste categories right now."
        );
        setStatus("error");
      }
    }

    load();

    return () => {
      controller.abort();
    };
  }, [reloadKey]);

  return { categories, status, errorMessage, retry };
}
