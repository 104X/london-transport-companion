import { tflRequest, hasTflCredentials } from "@/lib/tfl/client";
import { jsonEnvelope, jsonError } from "@/lib/tfl/http";
import { isCoordinateQuery, rankStopSearchMatches, toJourneySearchTarget } from "@/lib/tfl/location-resolver";
import { mockJourneyResults } from "@/lib/tfl/mock";
import { normalizeJourneyResults, normalizeSearchResults } from "@/lib/tfl/normalizers";
import { journeyResponseSchema, searchResponseSchema } from "@/lib/tfl/schemas";
import type { PlannerQuery } from "@/types/app";

function normalizeJourneyMode(mode: string) {
  const normalized = mode.trim().toLowerCase();
  if (normalized === "river") {
    return "river-bus";
  }

  return normalized;
}

async function resolveJourneyEndpointValue(value: string) {
  if (isCoordinateQuery(value)) {
    return value;
  }

  try {
    const searchPayload = await tflRequest(`/StopPoint/Search/${encodeURIComponent(value)}`, searchResponseSchema, {
      query: {
        includeHubs: true,
        maxResults: 8,
      },
      revalidate: 60,
      timeoutMs: 6_500,
    });
    const resolved = rankStopSearchMatches(normalizeSearchResults(searchPayload), value)[0];
    return toJourneySearchTarget(resolved) ?? value;
  } catch {
    return value;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from")?.trim();
  const to = searchParams.get("to")?.trim();

  if (!from || !to) {
    return jsonError("Both origin and destination are required.", 400);
  }

  const query: PlannerQuery = {
    from,
    to,
    fromName: searchParams.get("fromName") ?? undefined,
    toName: searchParams.get("toName") ?? undefined,
    date: searchParams.get("date") ?? undefined,
    time: searchParams.get("time") ?? undefined,
    timeIs: (searchParams.get("timeIs") as PlannerQuery["timeIs"]) ?? "Departing",
    modes: searchParams.getAll("mode").map(normalizeJourneyMode),
    accessibilityPreferences: searchParams.getAll("accessibilityPreference"),
  };

  if (!hasTflCredentials()) {
    return jsonEnvelope(
      mockJourneyResults(query),
      "mock",
      "Showing demo journeys. Add TFL_APP_KEY for live journey planning.",
    );
  }

  try {
    const [resolvedFrom, resolvedTo] = await Promise.all([
      resolveJourneyEndpointValue(from),
      resolveJourneyEndpointValue(to),
    ]);
    const payload = await tflRequest(
      `/Journey/JourneyResults/${encodeURIComponent(resolvedFrom)}/to/${encodeURIComponent(resolvedTo)}`,
      journeyResponseSchema,
      {
        query: {
          fromName: query.fromName,
          toName: query.toName,
          date: query.date ? query.date.replace(/-/g, "") : undefined,
          time: query.time ? query.time.replace(":", "") : undefined,
          timeIs: query.timeIs,
          mode: query.modes?.join(","),
          accessibilityPreference: query.accessibilityPreferences?.join(","),
        },
        revalidate: 20,
      },
    );

    return jsonEnvelope(normalizeJourneyResults(payload), "live");
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to plan that journey right now. Please try again shortly.",
      502,
    );
  }
}
