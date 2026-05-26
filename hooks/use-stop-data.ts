"use client";

import { useApiQuery } from "@/hooks/use-api-query";
import type { ArrivalPrediction, Coordinates, StopPlace } from "@/types/app";

interface StopRoute {
  lineId: string;
  lineName: string;
  direction?: string;
  destinationName?: string;
}

interface LineSequence {
  lineId: string;
  lineName: string;
  direction?: string;
  path: Coordinates[];
}

export function useNearbyStops(lat?: number, lon?: number) {
  const params = new URLSearchParams();
  if (typeof lat === "number") {
    params.set("lat", String(lat));
  }

  if (typeof lon === "number") {
    params.set("lon", String(lon));
  }

  return useApiQuery<StopPlace[]>(["nearby-stops", lat, lon], `/api/tfl/stops/nearby?${params.toString()}`, {
    enabled: typeof lat === "number" && typeof lon === "number",
  });
}

export function useStopDetail(stopId?: string) {
  return useApiQuery<StopPlace>(["stop-detail", stopId], `/api/tfl/stops/${stopId}`, {
    enabled: Boolean(stopId),
    staleTime: 120_000,
  });
}

export function useStopArrivals(stopId?: string) {
  return useApiQuery<ArrivalPrediction[]>(["stop-arrivals", stopId], `/api/tfl/stops/${stopId}/arrivals`, {
    enabled: Boolean(stopId),
    refetchInterval: 25_000,
    staleTime: 10_000,
  });
}

export function useStopRoutes(stopId?: string) {
  return useApiQuery<StopRoute[]>(["stop-routes", stopId], `/api/tfl/stops/${stopId}/route`, {
    enabled: Boolean(stopId),
    staleTime: 120_000,
  });
}

export function useLineSequence(lineId?: string, direction?: string) {
  return useApiQuery<LineSequence>(
    ["line-sequence", lineId, direction],
    `/api/tfl/lines/${lineId}/sequence/${direction ?? "all"}`,
    {
      enabled: Boolean(lineId && direction),
      staleTime: 300_000,
    },
  );
}
