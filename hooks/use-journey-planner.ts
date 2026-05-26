"use client";

import { useApiQuery } from "@/hooks/use-api-query";
import type { JourneyResult, PlannerQuery } from "@/types/app";

function buildQuery(params: PlannerQuery) {
  const search = new URLSearchParams();
  search.set("from", params.from);
  search.set("to", params.to);

  if (params.fromName) {
    search.set("fromName", params.fromName);
  }

  if (params.toName) {
    search.set("toName", params.toName);
  }

  if (params.date) {
    search.set("date", params.date);
  }

  if (params.time) {
    search.set("time", params.time);
  }

  if (params.timeIs) {
    search.set("timeIs", params.timeIs);
  }

  params.modes?.forEach((mode) => search.append("mode", mode));
  params.accessibilityPreferences?.forEach((value) => search.append("accessibilityPreference", value));

  return search.toString();
}

export function useJourneyPlanner(query?: PlannerQuery) {
  const search = query ? buildQuery(query) : "";

  return useApiQuery<JourneyResult[]>(["journey", search], `/api/tfl/journey?${search}`, {
    enabled: Boolean(query?.from && query?.to),
    staleTime: 15_000,
  });
}
