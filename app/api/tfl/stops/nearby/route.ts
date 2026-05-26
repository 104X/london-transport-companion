import { tflRequest, hasTflCredentials } from "@/lib/tfl/client";
import { DEFAULT_STOP_TYPES } from "@/lib/tfl/constants";
import { jsonEnvelope, jsonError } from "@/lib/tfl/http";
import { mockNearbyStops } from "@/lib/tfl/mock";
import { normalizeNearbyStops } from "@/lib/tfl/normalizers";
import { stopPointsResponseSchema } from "@/lib/tfl/schemas";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = searchParams.get("lat");
  const lon = searchParams.get("lon");

  if (!lat || !lon) {
    return jsonError("Latitude and longitude are required.", 400);
  }

  if (!hasTflCredentials()) {
    return jsonEnvelope(mockNearbyStops(), "mock", "Showing demo nearby stops. Add TFL_APP_KEY for live data.");
  }

  try {
    const payload = await tflRequest("/StopPoint", stopPointsResponseSchema, {
      query: {
        "location.lat": lat,
        "location.lon": lon,
        radius: searchParams.get("radius") ?? 350,
        stopTypes: DEFAULT_STOP_TYPES.join(","),
        returnLines: true,
        useStopPointHierarchy: true,
      },
      revalidate: 20,
    });

    return jsonEnvelope(normalizeNearbyStops(payload), "live");
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to load nearby stops right now. Please try again shortly.",
      502,
    );
  }
}
