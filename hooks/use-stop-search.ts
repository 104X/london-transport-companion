"use client";

import { useApiQuery } from "@/hooks/use-api-query";
import type { StopPlace } from "@/types/app";

export function useStopSearch(query: string, modes: string[] = []) {
  const params = new URLSearchParams();
  params.set("q", query);
  modes.forEach((mode) => params.append("mode", mode));

  return useApiQuery<StopPlace[]>(["stop-search", query, modes.join(",")], `/api/tfl/stops/search?${params}`, {
    enabled: query.trim().length > 1,
    staleTime: 60_000,
  });
}
