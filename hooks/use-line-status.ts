"use client";

import { useApiQuery } from "@/hooks/use-api-query";
import type { LineStatusEntry } from "@/types/app";

export function useLineStatus() {
  return useApiQuery<LineStatusEntry[]>(["line-status"], "/api/tfl/status", {
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}
