import { tflRequest, hasTflCredentials } from "@/lib/tfl/client";
import { jsonEnvelope, jsonError } from "@/lib/tfl/http";
import { normalizeStopRoutes } from "@/lib/tfl/normalizers";
import { stopRouteResponseSchema } from "@/lib/tfl/schemas";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!hasTflCredentials()) {
    return jsonEnvelope([], "mock");
  }

  try {
    const payload = await tflRequest(`/StopPoint/${encodeURIComponent(id)}/Route`, stopRouteResponseSchema, {
      revalidate: 120,
    });

    return jsonEnvelope(normalizeStopRoutes(payload), "live");
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to load route details right now. Please try again shortly.",
      502,
    );
  }
}
