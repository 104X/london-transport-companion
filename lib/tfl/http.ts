import { NextResponse } from "next/server";

import type { ApiEnvelope, DataSource } from "@/types/app";

export function jsonEnvelope<T>(data: T, source: DataSource, message?: string) {
  return NextResponse.json<ApiEnvelope<T>>(
    {
      data,
      generatedAt: new Date().toISOString(),
      source,
      message,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=20, stale-while-revalidate=40",
      },
    },
  );
}

export function jsonError(message: string, status = 500) {
  return NextResponse.json(
    {
      error: message,
      generatedAt: new Date().toISOString(),
    },
    { status },
  );
}
