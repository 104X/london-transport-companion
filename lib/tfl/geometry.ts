import type { Coordinates } from "@/types/app";

function toCoordinatePair(entry: unknown): [number, number] | null {
  if (!Array.isArray(entry) || entry.length < 2) {
    return null;
  }

  const first = entry[0];
  const second = entry[1];
  if (typeof first !== "number" || typeof second !== "number") {
    return null;
  }

  return [first, second];
}

function dedupeCoordinates(points: Coordinates[]) {
  return points.filter((point, index, items) => {
    const previous = items[index - 1];
    return !previous || previous.lat !== point.lat || previous.lon !== point.lon;
  });
}

export function parseJourneyLineString(lineString?: string): Coordinates[] {
  if (!lineString) {
    return [];
  }

  try {
    const raw = JSON.parse(lineString) as unknown;
    if (!Array.isArray(raw)) {
      return [];
    }

    return dedupeCoordinates(
      raw
        .map((entry) => toCoordinatePair(entry))
        .filter((entry): entry is [number, number] => Boolean(entry))
        .map(([lat, lon]) => ({ lat, lon })),
    );
  } catch {
    return [];
  }
}

function flattenLineStringSegments(value: unknown): Array<[number, number]> {
  if (!Array.isArray(value)) {
    return [];
  }

  if (value.every((entry) => Array.isArray(entry) && typeof entry[0] === "number" && typeof entry[1] === "number")) {
    return value.map((entry) => [entry[0] as number, entry[1] as number]);
  }

  return value.flatMap((entry) => flattenLineStringSegments(entry));
}

export function parseLineSequenceLineStrings(lineStrings?: string[]): Coordinates[] {
  if (!lineStrings?.length) {
    return [];
  }

  const candidates = lineStrings
    .map((lineString) => {
      try {
        return flattenLineStringSegments(JSON.parse(lineString));
      } catch {
        return [];
      }
    })
    .filter((entry) => entry.length > 0)
    .sort((left, right) => right.length - left.length);

  const dominant = candidates[0] ?? [];

  return dedupeCoordinates(
    dominant.map(([lon, lat]) => ({
      lat,
      lon,
    })),
  );
}
