import { tflRequest, hasTflCredentials } from "@/lib/tfl/client";
import { jsonEnvelope, jsonError } from "@/lib/tfl/http";
import { mockSearchResults } from "@/lib/tfl/mock";
import { normalizeSearchResults } from "@/lib/tfl/normalizers";
import { searchResponseSchema } from "@/lib/tfl/schemas";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";

  if (!query) {
    return jsonEnvelope([], "mock");
  }

  if (!hasTflCredentials()) {
    return jsonEnvelope(mockSearchResults(query), "mock", "Showing built-in demo results. Add TFL_APP_KEY for live data.");
  }

  try {
    const payload = await tflRequest(`/StopPoint/Search/${encodeURIComponent(query)}`, searchResponseSchema, {
      query: {
        modes: searchParams.getAll("mode").join(",") || undefined,
        includeHubs: true,
      },
      revalidate: 60,
    });

    return jsonEnvelope(normalizeSearchResults(payload), "live");
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to search stops right now. Please try again shortly.",
      502,
    );
  }
}
