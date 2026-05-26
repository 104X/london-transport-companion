import { z } from "zod";

const TFL_BASE_URL = "https://api.tfl.gov.uk";
const DEFAULT_TIMEOUT_MS = 12_000;

type Primitive = string | number | boolean;
type QueryValue = Primitive | Primitive[] | null | undefined;

function buildUrl(path: string, query: Record<string, QueryValue> = {}) {
  const url = new URL(path, TFL_BASE_URL);

  Object.entries(query).forEach(([key, rawValue]) => {
    if (rawValue === undefined || rawValue === null || rawValue === "") {
      return;
    }

    if (Array.isArray(rawValue)) {
      rawValue.forEach((value) => url.searchParams.append(key, String(value)));
      return;
    }

    url.searchParams.set(key, String(rawValue));
  });

  const appKey = process.env.TFL_APP_KEY?.trim();
  if (appKey) {
    url.searchParams.set("app_key", appKey);
  }

  return url.toString();
}

export function hasTflCredentials() {
  return Boolean(process.env.TFL_APP_KEY?.trim());
}

export async function tflRequest<TSchema extends z.ZodTypeAny>(
  path: string,
  schema: TSchema,
  options?: {
    query?: Record<string, QueryValue>;
    revalidate?: number;
    timeoutMs?: number;
  },
): Promise<z.infer<TSchema>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options?.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  try {
    const response = await fetch(buildUrl(path, options?.query), {
      headers: {
        Accept: "application/json",
      },
      next: {
        revalidate: options?.revalidate ?? 20,
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`TfL request failed: ${response.status}`);
    }

    const payload = await response.json();
    return schema.parse(payload);
  } finally {
    clearTimeout(timeout);
  }
}
