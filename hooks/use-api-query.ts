"use client";

import { useQuery, type UseQueryOptions } from "@tanstack/react-query";

import { fetchJson } from "@/lib/utils/fetch-json";
import type { ApiEnvelope } from "@/types/app";

export function useApiQuery<TData>(
  key: readonly unknown[],
  url: string,
  options?: Omit<UseQueryOptions<ApiEnvelope<TData>>, "queryKey" | "queryFn">,
) {
  return useQuery<ApiEnvelope<TData>>({
    queryKey: key,
    queryFn: () => fetchJson<TData>(url),
    retry: 1,
    staleTime: 20_000,
    ...options,
  });
}
