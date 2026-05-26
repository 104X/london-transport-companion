import { tflRequest, hasTflCredentials } from "@/lib/tfl/client";
import { STATUS_MODES } from "@/lib/tfl/constants";
import { jsonEnvelope, jsonError } from "@/lib/tfl/http";
import { mockLineStatus } from "@/lib/tfl/mock";
import { normalizeLineStatuses } from "@/lib/tfl/normalizers";
import { lineStatusResponseSchema } from "@/lib/tfl/schemas";

export async function GET() {
  if (!hasTflCredentials()) {
    return jsonEnvelope(mockLineStatus(), "mock", "Showing demo network status. Add TFL_APP_KEY for live status.");
  }

  try {
    const payload = await tflRequest(`/Line/Mode/${STATUS_MODES.join(",")}/Status`, lineStatusResponseSchema, {
      revalidate: 30,
    });

    return jsonEnvelope(normalizeLineStatuses(payload), "live");
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to load line status right now. Please try again shortly.",
      502,
    );
  }
}
