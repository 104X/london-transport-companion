import { coordinatesAreValid } from "@/lib/utils/format";
import type { StopPlace } from "@/types/app";

const COORDINATE_QUERY_PATTERN = /^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/;
const RAIL_LIKE_MODES = new Set(["tube", "dlr", "tram", "overground", "elizabeth-line", "national-rail"]);

function isHub(place: StopPlace) {
  return place.id.startsWith("HUB");
}

function normalizeSearchTerm(value: string) {
  return value.trim().toLowerCase();
}

function nameMatchScore(name: string, query: string) {
  const normalizedName = normalizeSearchTerm(name);
  const normalizedQuery = normalizeSearchTerm(query);

  if (!normalizedQuery) {
    return 0;
  }

  if (normalizedName === normalizedQuery) {
    return 5;
  }

  if (normalizedName.startsWith(`${normalizedQuery} `) || normalizedName.endsWith(` ${normalizedQuery}`)) {
    return 4;
  }

  if (normalizedName.includes(` ${normalizedQuery} `) || normalizedName.startsWith(normalizedQuery)) {
    return 3;
  }

  if (normalizedName.includes(normalizedQuery)) {
    return 2;
  }

  return 0;
}

export function isCoordinateQuery(value: string) {
  return COORDINATE_QUERY_PATTERN.test(value);
}

export function rankStopSearchMatches(matches: StopPlace[], query = "") {
  return [...matches].sort((left, right) => {
    const leftNameScore = nameMatchScore(left.name, query);
    const rightNameScore = nameMatchScore(right.name, query);
    if (leftNameScore !== rightNameScore) {
      return rightNameScore - leftNameScore;
    }

    if (isHub(left) !== isHub(right)) {
      return isHub(left) ? -1 : 1;
    }

    const leftRailLike = left.modes.some((mode) => RAIL_LIKE_MODES.has(mode));
    const rightRailLike = right.modes.some((mode) => RAIL_LIKE_MODES.has(mode));
    if (leftRailLike !== rightRailLike) {
      return leftRailLike ? -1 : 1;
    }

    if (left.modes.includes("bus") !== right.modes.includes("bus")) {
      return left.modes.includes("bus") ? 1 : -1;
    }

    return left.name.localeCompare(right.name);
  });
}

export function toJourneySearchTarget(place?: StopPlace) {
  if (!place || !coordinatesAreValid(place.coordinates)) {
    return undefined;
  }

  return `${place.coordinates.lat},${place.coordinates.lon}`;
}
