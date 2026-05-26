export type DataSource = "live" | "mock";

export interface Coordinates {
  lat: number;
  lon: number;
}

export interface StopPlace {
  id: string;
  name: string;
  modes: string[];
  indicator?: string;
  stopLetter?: string;
  towards?: string;
  zone?: string;
  distance?: number;
  lines: string[];
  lineIds?: string[];
  coordinates: Coordinates;
}

export interface MatchedArea extends StopPlace {
  rank: number;
}

export interface SavedPlace extends StopPlace {
  savedAt: string;
}

export interface RecentJourney {
  id: string;
  fromLabel: string;
  toLabel: string;
  query: PlannerQuery;
  fromPlace?: StopPlace;
  toPlace?: StopPlace;
  plannedAt: string;
}

export interface JourneyLeg {
  id: string;
  mode: string;
  instruction: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  departurePoint: StopPlace;
  arrivalPoint: StopPlace;
  path: Coordinates[];
  lineId?: string;
  lineName?: string;
  routeName?: string;
  disruptions: string[];
  isWalking: boolean;
  accessibilityWarnings: string[];
}

export interface JourneyResult {
  id: string;
  durationMinutes: number;
  departureTime: string;
  arrivalTime: string;
  fareText?: string;
  interchangeCount: number;
  disruptions: string[];
  legs: JourneyLeg[];
}

export interface ArrivalPrediction {
  id: string;
  lineId: string;
  lineName: string;
  destinationName: string;
  timeToStation: number;
  expectedArrival: string;
  platformName?: string;
  towards?: string;
  stationName?: string;
  modeName?: string;
}

export interface LineStatusEntry {
  id: string;
  lineId: string;
  lineName: string;
  modeName: string;
  severity: string;
  statusClass: "good" | "warning" | "danger" | "info";
  details: string[];
  disruptionSummary?: string;
}

export interface StopDiscoveryNode extends StopPlace {
  groupId: "underground-light-rail" | "rail" | "bus" | "ferry";
  groupLabel: string;
  distanceFromSearch?: number;
  liveArrivals: ArrivalPrediction[];
  lineStatuses: LineStatusEntry[];
}

export interface StopDiscoveryResult {
  query: string;
  resolvedPlace?: StopPlace;
  matchedAreas: MatchedArea[];
  nodes: StopDiscoveryNode[];
  ambiguous: boolean;
}

export interface ApiEnvelope<T> {
  data: T;
  generatedAt: string;
  source: DataSource;
  message?: string;
}

export interface PlannerQuery {
  from: string;
  to: string;
  fromName?: string;
  toName?: string;
  date?: string;
  time?: string;
  timeIs?: "Departing" | "Arriving";
  modes?: string[];
  accessibilityPreferences?: string[];
}
