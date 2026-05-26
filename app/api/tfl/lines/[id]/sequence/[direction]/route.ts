import { tflRequest, hasTflCredentials } from "@/lib/tfl/client";
import { jsonEnvelope, jsonError } from "@/lib/tfl/http";
import { mockLineSequence } from "@/lib/tfl/mock";
import { normalizeLineSequence } from "@/lib/tfl/normalizers";
import { lineRouteSequenceSchema } from "@/lib/tfl/schemas";

export async function GET(request: Request, { params }: { params: Promise<{ id: string; direction: string }> }) {
  const { id, direction } = await params;
  const { searchParams } = new URL(request.url);

  if (!hasTflCredentials()) {
    return jsonEnvelope(
      mockLineSequence(id, direction),
      "mock",
      "Showing demo line geometry. Add TFL_APP_KEY for live route sequence data.",
    );
  }

  try {
    const payload = await tflRequest(`/Line/${encodeURIComponent(id)}/Route/Sequence/${encodeURIComponent(direction)}`, lineRouteSequenceSchema, {
      query: {
        serviceTypes: searchParams.get("serviceTypes") ?? "Regular",
      },
      revalidate: 300,
      timeoutMs: 8_000,
    });

    return jsonEnvelope(normalizeLineSequence(payload), "live");
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to load this line path right now. Please try again shortly.",
      502,
    );
  }
}
