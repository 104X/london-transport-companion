import type { ArrivalPrediction, Coordinates, JourneyLeg, StopPlace } from "@/types/app";

export function formatClock(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatMinutes(value: number) {
  if (value < 1) {
    return "<1 min";
  }

  return `${Math.round(value)} min`;
}

export function formatArrivalCountdown(arrival: ArrivalPrediction) {
  if (arrival.timeToStation < 60) {
    return `${Math.max(0, arrival.timeToStation)}s`;
  }

  return `${Math.round(arrival.timeToStation / 60)}m`;
}

export function formatDistanceMeters(value?: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return undefined;
  }

  if (value < 1000) {
    return `${Math.round(value)}m`;
  }

  return `${(value / 1000).toFixed(1)} km`;
}

export function formatModes(modes: string[]) {
  return modes
    .map((mode) => mode.replace(/-/g, " "))
    .map((mode) => mode.replace(/\b\w/g, (match) => match.toUpperCase()))
    .join(", ");
}

export function coordinatesAreValid(point?: Partial<Coordinates> | null): point is Coordinates {
  return Boolean(
    point &&
      typeof point.lat === "number" &&
      typeof point.lon === "number" &&
      Number.isFinite(point.lat) &&
      Number.isFinite(point.lon),
  );
}

export function initialsFromPlace(place: Pick<StopPlace, "name">) {
  return place.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function buildJourneyPolyline(legs: JourneyLeg[]) {
  return legs
    .flatMap((leg) => leg.path)
    .filter((point, index, points) => {
      const previous = points[index - 1];
      return !previous || previous.lat !== point.lat || previous.lon !== point.lon;
    });
}
