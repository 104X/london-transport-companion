import { tflRequest, hasTflCredentials } from "@/lib/tfl/client";
import { jsonEnvelope, jsonError } from "@/lib/tfl/http";
import { mockStopDetail } from "@/lib/tfl/mock";
import { normalizeStopDetail } from "@/lib/tfl/normalizers";
import { stopPointSchema } from "@/lib/tfl/schemas";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!hasTflCredentials()) {
    return jsonEnvelope(mockStopDetail(id), "mock", "Showing a demo stop profile. Add TFL_APP_KEY for live data.");
  }

  try {
    const payload = await tflRequest(`/StopPoint/${encodeURIComponent(id)}`, stopPointSchema, {
      revalidate: 120,
    });

    return jsonEnvelope(normalizeStopDetail(payload), "live");
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to load this stop right now. Please try again shortly.",
      502,
    );
  }
}
