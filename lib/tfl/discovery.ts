import type { Coordinates, LineStatusEntry, MatchedArea, StopDiscoveryNode, StopPlace } from "@/types/app";

const GROUP_PRIORITY = {
  "underground-light-rail": 0,
  rail: 1,
  bus: 2,
  ferry: 3,
} as const;

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}

export function distanceBetweenPoints(from: Coordinates, to: Coordinates) {
  const earthRadius = 6_371_000;
  const latDelta = toRadians(to.lat - from.lat);
  const lonDelta = toRadians(to.lon - from.lon);
  const fromLat = toRadians(from.lat);
  const toLat = toRadians(to.lat);
  const haversine =
    Math.sin(latDelta / 2) * Math.sin(latDelta / 2) +
    Math.cos(fromLat) * Math.cos(toLat) * Math.sin(lonDelta / 2) * Math.sin(lonDelta / 2);

  return 2 * earthRadius * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function transportGroupForModes(modes: string[]) {
  const values = new Set(modes);

  if (values.has("river-bus") || values.has("ferry")) {
    return {
      id: "ferry" as const,
      label: "Ferry",
    };
  }

  if (values.has("elizabeth-line") || values.has("national-rail") || values.has("international-rail") || values.has("overground")) {
    return {
      id: "rail" as const,
      label: "Elizabeth line / rail",
    };
  }

  if (values.has("tube") || values.has("dlr") || values.has("tram")) {
    return {
      id: "underground-light-rail" as const,
      label: "Underground / light rail",
    };
  }

  return {
    id: "bus" as const,
    label: "Bus",
  };
}

export function dedupePlaces(places: StopPlace[]) {
  const seen = new Set<string>();

  return places.filter((place) => {
    if (!place.id || seen.has(place.id)) {
      return false;
    }

    seen.add(place.id);
    return true;
  });
}

export function sortMatchedAreas(places: StopPlace[], center?: Coordinates): MatchedArea[] {
  const deduped = dedupePlaces(places);

  return deduped
    .map((place, index) => ({
      ...place,
      rank: index + 1,
      distance: center ? distanceBetweenPoints(center, place.coordinates) : place.distance,
    }))
    .sort((left, right) => {
      const leftDistance = left.distance ?? Number.MAX_SAFE_INTEGER;
      const rightDistance = right.distance ?? Number.MAX_SAFE_INTEGER;
      return leftDistance - rightDistance || left.rank - right.rank;
    });
}

export function sortDiscoveryNodes(nodes: StopDiscoveryNode[]) {
  return [...nodes].sort((left, right) => {
    const groupDelta = GROUP_PRIORITY[left.groupId] - GROUP_PRIORITY[right.groupId];
    if (groupDelta !== 0) {
      return groupDelta;
    }

    const leftDistance = left.distanceFromSearch ?? Number.MAX_SAFE_INTEGER;
    const rightDistance = right.distanceFromSearch ?? Number.MAX_SAFE_INTEGER;
    return leftDistance - rightDistance || left.name.localeCompare(right.name);
  });
}

export function lineStatusesForNode(place: StopPlace, statusMap: Map<string, LineStatusEntry>) {
  const seen = new Set<string>();
  const statuses: LineStatusEntry[] = [];

  for (const lineId of place.lineIds ?? []) {
    const status = statusMap.get(lineId);
    if (!status || seen.has(status.id)) {
      continue;
    }

    seen.add(status.id);
    statuses.push(status);
  }

  return statuses;
}
