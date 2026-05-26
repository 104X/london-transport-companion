import { tflRequest, hasTflCredentials } from "@/lib/tfl/client";
import { dedupePlaces, distanceBetweenPoints, lineStatusesForNode, sortDiscoveryNodes, sortMatchedAreas, transportGroupForModes } from "@/lib/tfl/discovery";
import { jsonEnvelope, jsonError } from "@/lib/tfl/http";
import { mockStopDiscovery } from "@/lib/tfl/mock";
import { normalizeArrivals, normalizeLineStatuses, normalizeSearchResults, normalizeStopDetail } from "@/lib/tfl/normalizers";
import { arrivalsResponseSchema, lineStatusResponseSchema, searchResponseSchema, stopPointSchema } from "@/lib/tfl/schemas";
import type { LineStatusEntry, StopDiscoveryNode, StopPlace } from "@/types/app";

const MAX_MATCHES = 8;
const MAX_DETAIL_MATCHES = 5;
const MAX_NODES = 12;
const MAX_LINE_STATUS_IDS = 20;
const STATUS_SUPPORTED_MODES = new Set(["tube", "dlr", "tram", "overground", "elizabeth-line", "river-bus"]);

function isHub(place: StopPlace) {
  return place.id.startsWith("HUB");
}

function prioritizeMatches(matches: StopPlace[]) {
  return [...matches].sort((left, right) => {
    if (isHub(left) !== isHub(right)) {
      return isHub(left) ? -1 : 1;
    }

    if (left.modes.includes("bus") !== right.modes.includes("bus")) {
      return left.modes.includes("bus") ? 1 : -1;
    }

    return left.name.localeCompare(right.name);
  });
}

function expandDetailNodes(detail: any) {
  const normalized = normalizeStopDetail(detail);
  const children = Array.isArray(detail.children)
    ? detail.children
        .map((child: unknown) => normalizeStopDetail(child))
        .filter((child: StopPlace) => child.modes.length > 0)
    : [];

  if (children.length > 0 && (detail.id?.startsWith("HUB") || detail.stopType === "TransportInterchange")) {
    return children;
  }

  return normalized.modes.length > 0 ? [normalized] : [];
}

function buildStatusMap(statuses: LineStatusEntry[]) {
  return new Map(statuses.map((status) => [status.lineId, status] as const));
}

function uniqueLineIds(nodes: StopPlace[]) {
  return Array.from(
    new Set(
      nodes.flatMap((node) => {
        if (!node.modes.some((mode) => STATUS_SUPPORTED_MODES.has(mode))) {
          return [];
        }

        return node.lineIds ?? [];
      }),
    ),
  ).slice(0, MAX_LINE_STATUS_IDS);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";

  if (!query) {
    return jsonEnvelope(
      {
        query,
        matchedAreas: [],
        nodes: [],
        ambiguous: false,
      },
      "mock",
    );
  }

  if (!hasTflCredentials()) {
    return jsonEnvelope(
      mockStopDiscovery(query),
      "mock",
      "Showing demo area results. Add TFL_APP_KEY for live nearby transport discovery.",
    );
  }

  try {
    const searchPayload = await tflRequest(`/StopPoint/Search/${encodeURIComponent(query)}`, searchResponseSchema, {
      query: {
        includeHubs: true,
        maxResults: MAX_MATCHES,
      },
      revalidate: 45,
    });

    const searchResults = normalizeSearchResults(searchPayload);
    if (searchResults.length === 0) {
      return jsonEnvelope(
        {
          query,
          matchedAreas: [],
          nodes: [],
          ambiguous: false,
        },
        "live",
      );
    }

    const prioritized = prioritizeMatches(searchResults);
    const resolvedPlace = prioritized[0];
    const matchedAreas = sortMatchedAreas(prioritized.slice(0, MAX_MATCHES), resolvedPlace.coordinates);
    const detailIds = matchedAreas.slice(0, MAX_DETAIL_MATCHES).map((place) => place.id);

    const detailResponses = await Promise.allSettled(
      detailIds.map((id) =>
        tflRequest(`/StopPoint/${encodeURIComponent(id)}`, stopPointSchema, {
          revalidate: 90,
          timeoutMs: 7_500,
        }),
      ),
    );

    const detailNodes = detailResponses.flatMap((result) => (result.status === "fulfilled" ? expandDetailNodes(result.value) : []));
    const candidateNodes = dedupePlaces(
      [...detailNodes, ...matchedAreas]
        .filter((place) => place.id !== resolvedPlace.id || !isHub(place))
        .filter((place) => place.modes.length > 0),
    )
      .map((place) => ({
        ...place,
        distanceFromSearch: distanceBetweenPoints(resolvedPlace.coordinates, place.coordinates),
      }))
      .filter((place) => place.distanceFromSearch <= 1_600)
      .sort((left, right) => left.distanceFromSearch - right.distanceFromSearch)
      .slice(0, MAX_NODES);

    const lineIds = uniqueLineIds(candidateNodes);
    let lineStatuses: LineStatusEntry[] = [];
    if (lineIds.length > 0) {
      try {
        const statusPayload = await tflRequest(`/Line/${encodeURIComponent(lineIds.join(","))}/Status`, lineStatusResponseSchema, {
          query: { detail: true },
          revalidate: 30,
          timeoutMs: 7_500,
        });
        lineStatuses = normalizeLineStatuses(statusPayload);
      } catch {
        lineStatuses = [];
      }
    }
    const statusMap = buildStatusMap(lineStatuses);

    const arrivalResponses = await Promise.allSettled(
      candidateNodes.map((node) =>
        tflRequest(`/StopPoint/${encodeURIComponent(node.id)}/Arrivals`, arrivalsResponseSchema, {
          revalidate: 20,
          timeoutMs: 6_500,
        }),
      ),
    );

    const nodes: StopDiscoveryNode[] = candidateNodes.map((node, index) => {
      const group = transportGroupForModes(node.modes);
      const arrivals = arrivalResponses[index];

      return {
        ...node,
        groupId: group.id,
        groupLabel: group.label,
        liveArrivals: arrivals?.status === "fulfilled" ? normalizeArrivals(arrivals.value).slice(0, 3) : [],
        lineStatuses: lineStatusesForNode(node, statusMap),
      };
    });

    return jsonEnvelope(
      {
        query,
        resolvedPlace,
        matchedAreas,
        nodes: sortDiscoveryNodes(nodes),
        ambiguous: matchedAreas.length > 1,
      },
      "live",
    );
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to search this area right now. Please try again shortly.",
      502,
    );
  }
}
