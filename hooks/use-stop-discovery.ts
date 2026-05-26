"use client";

import { useApiQuery } from "@/hooks/use-api-query";
import type { StopDiscoveryResult } from "@/types/app";

export function useStopDiscovery(query: string) {
  const params = new URLSearchParams();
  params.set("q", query);

  return useApiQuery<StopDiscoveryResult>(["stop-discovery", query], `/api/tfl/stops/discover?${params.toString()}`, {
    enabled: query.trim().length > 1,
    staleTime: 30_000,
  });
}
