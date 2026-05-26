import { tflRequest, hasTflCredentials } from "@/lib/tfl/client";
import { jsonEnvelope, jsonError } from "@/lib/tfl/http";
import { mockArrivals } from "@/lib/tfl/mock";
import { normalizeArrivals } from "@/lib/tfl/normalizers";
import { arrivalsResponseSchema } from "@/lib/tfl/schemas";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!hasTflCredentials()) {
    return jsonEnvelope(mockArrivals(id), "mock", "Showing demo arrivals. Add TFL_APP_KEY for live predictions.");
  }

  try {
    const payload = await tflRequest(`/StopPoint/${encodeURIComponent(id)}/Arrivals`, arrivalsResponseSchema, {
      revalidate: 20,
    });

    return jsonEnvelope(normalizeArrivals(payload), "live");
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to load arrivals right now. Please try again shortly.",
      502,
    );
  }
}
