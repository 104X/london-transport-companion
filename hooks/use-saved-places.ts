"use client";

import { useEffect, useState } from "react";

import {
  getRecentJourneys,
  getRecentPlaces,
  getSavedPlaces,
  pushRecentJourney,
  pushRecentPlace,
  removeSavedPlace,
  savePlace,
} from "@/lib/utils/session";
import type { PlannerQuery, RecentJourney, SavedPlace, StopPlace } from "@/types/app";

export function useSavedPlaces() {
  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>([]);
  const [recentPlaces, setRecentPlaces] = useState<StopPlace[]>([]);
  const [recentJourneys, setRecentJourneys] = useState<RecentJourney[]>([]);

  useEffect(() => {
    setSavedPlaces(getSavedPlaces());
    setRecentPlaces(getRecentPlaces());
    setRecentJourneys(getRecentJourneys());
  }, []);

  return {
    savedPlaces,
    recentPlaces,
    recentJourneys,
    addSavedPlace(place: StopPlace) {
      setSavedPlaces(savePlace(place));
    },
    removeSavedPlace(id: string) {
      setSavedPlaces(removeSavedPlace(id));
    },
    addRecentPlace(place: StopPlace) {
      setRecentPlaces(pushRecentPlace(place));
    },
    addRecentJourney(query: PlannerQuery, fromPlace?: StopPlace, toPlace?: StopPlace) {
      setRecentJourneys(pushRecentJourney(query, fromPlace, toPlace));
    },
  };
}
