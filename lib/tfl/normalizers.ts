import {
  arrivalsResponseSchema,
  journeyResponseSchema,
  lineRouteSequenceSchema,
  lineStatusResponseSchema,
  searchResponseSchema,
  stopPointSchema,
  stopPointsResponseSchema,
  stopRouteResponseSchema,
} from "@/lib/tfl/schemas";
import { canonicalLineName, findLineNameInText } from "@/lib/tfl/colors";
import { parseJourneyLineString, parseLineSequenceLineStrings } from "@/lib/tfl/geometry";
import type {
  ArrivalPrediction,
  JourneyLeg,
  JourneyResult,
  LineStatusEntry,
  StopPlace,
} from "@/types/app";

type LineReference = {
  id?: string;
  name?: string;
};

function normalizeLineReference(line?: LineReference) {
  const fallback = line?.name || line?.id || "";
  return canonicalLineName(fallback) ?? fallback;
}

function normalizePoint(point: unknown, fallbackName: string): StopPlace {
  const parsed = stopPointSchema.safeParse(point);
  const value = parsed.success ? parsed.data : {};

  return {
    id: value.id ?? crypto.randomUUID(),
    name: value.commonName ?? fallbackName,
    modes: value.modes ?? [],
    lines: value.lines?.map(normalizeLineReference).filter(Boolean) ?? [],
    lineIds: value.lines?.map((line: LineReference) => line.id || line.name || "").filter(Boolean) ?? [],
    indicator: value.indicator,
    stopLetter: value.stopLetter,
    towards: value.towards,
    zone: value.zone,
    distance: value.distance,
    coordinates: {
      lat: value.lat ?? 51.5074,
      lon: value.lon ?? -0.1278,
    },
  };
}

export function normalizeSearchResults(payload: unknown): StopPlace[] {
  const parsed = searchResponseSchema.parse(payload);

  return parsed.matches.map((match) => ({
    id: match.id ?? crypto.randomUUID(),
    name: match.name ?? "Unnamed stop",
    modes: match.modes ?? [],
    lines: match.lines?.map(normalizeLineReference).filter(Boolean) ?? [],
    lineIds: match.lines?.map((line: LineReference) => line.id || line.name || "").filter(Boolean) ?? [],
    indicator: match.indicator,
    stopLetter: match.stopLetter,
    towards: match.towards,
    zone: match.zone,
    coordinates: {
      lat: match.lat ?? 51.5074,
      lon: match.lon ?? -0.1278,
    },
  }));
}

export function normalizeStopDetail(payload: unknown): StopPlace {
  const parsed = stopPointSchema.parse(payload);
  return normalizePoint(parsed, parsed.commonName ?? "Selected stop");
}

export function normalizeNearbyStops(payload: unknown): StopPlace[] {
  const parsed = stopPointsResponseSchema.parse(payload);
  return parsed.stopPoints.map((stop) => ({
    id: stop.id ?? crypto.randomUUID(),
    name: stop.commonName ?? "Nearby stop",
    modes: stop.modes ?? [],
    indicator: stop.indicator,
    stopLetter: stop.stopLetter,
    towards: stop.towards,
    distance: stop.distance,
    zone: stop.zone,
    lines: stop.lines?.map(normalizeLineReference).filter(Boolean) ?? [],
    lineIds: stop.lines?.map((line: LineReference) => line.id || line.name || "").filter(Boolean) ?? [],
    coordinates: {
      lat: stop.lat ?? 51.5074,
      lon: stop.lon ?? -0.1278,
    },
  }));
}

export function normalizeArrivals(payload: unknown): ArrivalPrediction[] {
  const parsed = arrivalsResponseSchema.parse(payload);

  return parsed
    .map((prediction) => ({
      id: prediction.id ?? crypto.randomUUID(),
      lineId: prediction.lineId ?? "unknown",
      lineName: canonicalLineName(prediction.lineName ?? prediction.lineId) ?? prediction.lineName ?? prediction.lineId ?? "Unknown",
      destinationName: prediction.destinationName ?? "Destination pending",
      timeToStation: prediction.timeToStation ?? 0,
      expectedArrival: prediction.expectedArrival ?? new Date().toISOString(),
      platformName: prediction.platformName,
      towards: prediction.towards,
      stationName: prediction.stationName,
      modeName: prediction.modeName,
    }))
    .sort((left, right) => left.timeToStation - right.timeToStation);
}

function severityClass(severity: string): LineStatusEntry["statusClass"] {
  const normalized = severity.toLowerCase();
  if (normalized.includes("good")) {
    return "good";
  }

  if (normalized.includes("minor") || normalized.includes("part")) {
    return "warning";
  }

  if (normalized.includes("severe") || normalized.includes("suspend") || normalized.includes("closure")) {
    return "danger";
  }

  return "info";
}

export function normalizeLineStatuses(payload: unknown): LineStatusEntry[] {
  const parsed = lineStatusResponseSchema.parse(payload);

  return parsed.map((line) => {
    const statuses = line.lineStatuses ?? [];
    const primary = statuses[0];

    return {
      id: line.id ?? crypto.randomUUID(),
      lineId: line.id ?? "unknown",
      lineName: line.name ?? "Unknown line",
      modeName: line.modeName ?? "network",
      severity: primary?.statusSeverityDescription ?? "Status unavailable",
      statusClass: severityClass(primary?.statusSeverityDescription ?? ""),
      details: statuses.map((status) => status.reason || status.statusSeverityDescription || "Details unavailable"),
      disruptionSummary: primary?.reason,
    };
  });
}

function normalizeLegPath(leg: NonNullable<ReturnType<typeof journeyResponseSchema.parse>["journeys"]>[number]["legs"][number]) {
  const lineStringPath = parseJourneyLineString(leg.path?.lineString);
  if (lineStringPath.length > 1) {
    return lineStringPath;
  }

  const stopPoints = leg.path?.stopPoints ?? [];
  if (stopPoints.length > 1) {
    return stopPoints
      .filter((point) => typeof point.lat === "number" && typeof point.lon === "number")
      .map((point) => ({ lat: point.lat as number, lon: point.lon as number }));
  }

  const departureLat = leg.departurePoint?.lat;
  const departureLon = leg.departurePoint?.lon;
  const arrivalLat = leg.arrivalPoint?.lat;
  const arrivalLon = leg.arrivalPoint?.lon;

  if (
    typeof departureLat === "number" &&
    typeof departureLon === "number" &&
    typeof arrivalLat === "number" &&
    typeof arrivalLon === "number"
  ) {
    return [
      { lat: departureLat, lon: departureLon },
      { lat: arrivalLat, lon: arrivalLon },
    ];
  }

  return [];
}

function normalizeJourneyLeg(
  leg: NonNullable<ReturnType<typeof journeyResponseSchema.parse>["journeys"]>[number]["legs"][number],
): JourneyLeg {
  const instruction = leg.instruction?.summary ?? leg.instruction?.detailed ?? "Travel";
  const mode = leg.mode?.id ?? leg.mode?.name ?? "unknown";
  const isWalking = mode.toLowerCase() === "walking";
  const inferredLineName =
    canonicalLineName(leg.lineOptions?.[0]?.name ?? leg.lineOptions?.[0]?.id) ??
    canonicalLineName(leg.routeOptions?.[0]?.name) ??
    (!isWalking
      ? findLineNameInText(instruction) ??
        leg.disruptions
          ?.map((item) => findLineNameInText(item.description || item.categoryDescription))
          .find(Boolean)
      : undefined);
  const lineId = leg.lineOptions?.[0]?.id ?? inferredLineName?.toLowerCase().replace(/\s*&\s*/g, "-").replace(/\s+/g, "-");
  const lineName = inferredLineName;

  return {
    id: leg.id ?? crypto.randomUUID(),
    mode,
    instruction,
    departureTime: leg.departureTime ?? new Date().toISOString(),
    arrivalTime: leg.arrivalTime ?? new Date().toISOString(),
    durationMinutes: leg.duration ?? 0,
    departurePoint: normalizePoint(leg.departurePoint, "Origin"),
    arrivalPoint: normalizePoint(leg.arrivalPoint, "Destination"),
    path: normalizeLegPath(leg),
    lineId,
    lineName,
    routeName: canonicalLineName(leg.routeOptions?.[0]?.name) ?? leg.routeOptions?.[0]?.name,
    disruptions:
      leg.disruptions?.map((item) => item.description || item.categoryDescription || "Disruption reported").filter(Boolean) ??
      [],
    isWalking,
    accessibilityWarnings: [],
  };
}

export function normalizeJourneyResults(payload: unknown): JourneyResult[] {
  const parsed = journeyResponseSchema.parse(payload);

  return parsed.journeys.map((journey, index) => {
    const legs = journey.legs.map(normalizeJourneyLeg);
    const disruptions = legs.flatMap((leg) => leg.disruptions);

    return {
      id: `journey-${index + 1}`,
      durationMinutes: journey.duration ?? 0,
      departureTime: journey.startDateTime ?? legs[0]?.departureTime ?? new Date().toISOString(),
      arrivalTime:
        journey.arrivalDateTime ?? legs[legs.length - 1]?.arrivalTime ?? new Date().toISOString(),
      fareText: typeof journey.fare?.totalCost === "number" ? `Approx. £${(journey.fare.totalCost / 100).toFixed(2)}` : undefined,
      interchangeCount: Math.max(0, legs.filter((leg) => !leg.isWalking).length - 1),
      disruptions,
      legs,
    };
  });
}

export function normalizeStopRoutes(payload: unknown) {
  const parsed = stopRouteResponseSchema.parse(payload);
  const seen = new Set<string>();

  return parsed.reduce<
    Array<{
      lineId: string;
      lineName: string;
      direction?: string;
      destinationName?: string;
    }>
  >((routes, route) => {
    const normalizedRoute = {
      lineId: route.lineId ?? "unknown",
      lineName: canonicalLineName(route.lineName ?? route.lineId) ?? route.lineName ?? route.lineId ?? "Unknown line",
      direction: route.direction,
      destinationName: route.destinationName,
    };
    const dedupeKey = [
      normalizedRoute.lineId,
      normalizedRoute.lineName,
      normalizedRoute.direction ?? "",
      normalizedRoute.destinationName ?? "",
    ].join("|");

    if (seen.has(dedupeKey)) {
      return routes;
    }

    seen.add(dedupeKey);
    routes.push(normalizedRoute);
    return routes;
  }, []);
}

export function normalizeLineSequence(payload: unknown) {
  const parsed = lineRouteSequenceSchema.parse(payload);
  return {
    lineId: parsed.lineId ?? "unknown",
    lineName: parsed.lineName ?? parsed.lineId ?? "Unknown line",
    direction: parsed.direction,
    path: parseLineSequenceLineStrings(parsed.lineStrings),
  };
}
