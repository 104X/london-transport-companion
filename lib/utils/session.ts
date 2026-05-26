import type { PlannerQuery, RecentJourney, SavedPlace, StopPlace } from "@/types/app";

const SAVED_KEY = "ltc-saved-places";
const RECENT_KEY = "ltc-recent-places";
const RECENT_JOURNEYS_KEY = "ltc-recent-journeys";

function readStorage<T>(key: string): T[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const value = window.sessionStorage.getItem(key);
    return value ? (JSON.parse(value) as T[]) : [];
  } catch {
    return [];
  }
}

function writeStorage<T>(key: string, value: T[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.setItem(key, JSON.stringify(value));
}

export function getSavedPlaces() {
  return readStorage<SavedPlace>(SAVED_KEY);
}

export function savePlace(place: StopPlace) {
  const current = getSavedPlaces().filter((entry) => entry.id !== place.id);
  const next: SavedPlace[] = [{ ...place, savedAt: new Date().toISOString() }, ...current].slice(0, 8);
  writeStorage(SAVED_KEY, next);
  return next;
}

export function removeSavedPlace(id: string) {
  const next = getSavedPlaces().filter((entry) => entry.id !== id);
  writeStorage(SAVED_KEY, next);
  return next;
}

export function getRecentPlaces() {
  return readStorage<StopPlace>(RECENT_KEY);
}

export function pushRecentPlace(place: StopPlace) {
  const current = getRecentPlaces().filter((entry) => entry.id !== place.id);
  const next = [place, ...current].slice(0, 6);
  writeStorage(RECENT_KEY, next);
  return next;
}

export function getRecentJourneys() {
  return readStorage<RecentJourney>(RECENT_JOURNEYS_KEY);
}

export function pushRecentJourney(query: PlannerQuery, fromPlace?: StopPlace, toPlace?: StopPlace) {
  const fromLabel = query.fromName ?? fromPlace?.name ?? query.from;
  const toLabel = query.toName ?? toPlace?.name ?? query.to;
  const id = `${fromLabel}::${toLabel}`.toLowerCase();
  const current = getRecentJourneys().filter((entry) => entry.id !== id);
  const next: RecentJourney[] = [
    {
      id,
      fromLabel,
      toLabel,
      query,
      fromPlace,
      toPlace,
      plannedAt: new Date().toISOString(),
    },
    ...current,
  ].slice(0, 6);

  writeStorage(RECENT_JOURNEYS_KEY, next);
  return next;
}
