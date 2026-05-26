import type {
  ArrivalPrediction,
  Coordinates,
  JourneyResult,
  LineStatusEntry,
  PlannerQuery,
  StopDiscoveryResult,
  StopPlace,
} from "@/types/app";

const anchor = {
  lat: 51.5074,
  lon: -0.1278,
};

export function mockSearchResults(query: string): StopPlace[] {
  const seeds: StopPlace[] = [
    {
      id: "940GZZLUVIC",
      name: "Victoria Underground Station",
      modes: ["tube"],
      indicator: "Underground",
      zone: "1",
      lines: ["Victoria", "District", "Circle"],
      coordinates: { lat: 51.4965, lon: -0.1447 },
    },
    {
      id: "490008660N",
      name: "Trafalgar Square / Charing Cross Station",
      modes: ["bus"],
      stopLetter: "N",
      indicator: "Stop N",
      lines: ["3", "12", "88", "159"],
      towards: "Westminster",
      coordinates: { lat: 51.5079, lon: -0.1281 },
    },
    {
      id: "940GZZLULBG",
      name: "London Bridge Underground Station",
      modes: ["tube", "national-rail"],
      indicator: "Station",
      zone: "1",
      lines: ["Northern", "Jubilee"],
      coordinates: { lat: 51.5052, lon: -0.0860 },
    },
  ];

  const needle = query.trim().toLowerCase();
  if (!needle) {
    return seeds;
  }

  return seeds.filter((place) => place.name.toLowerCase().includes(needle));
}

export function mockNearbyStops(): StopPlace[] {
  return [
    {
      id: "490000235Z",
      name: "Leicester Square Station",
      modes: ["bus", "tube"],
      indicator: "Stop Z",
      stopLetter: "Z",
      lines: ["24", "29", "176", "Northern", "Piccadilly"],
      distance: 95,
      coordinates: { lat: 51.5107, lon: -0.1302 },
    },
    {
      id: "490000089A",
      name: "Aldwych / Drury Lane",
      modes: ["bus"],
      indicator: "Stop A",
      stopLetter: "A",
      lines: ["1", "68", "188"],
      distance: 180,
      towards: "Holborn",
      coordinates: { lat: 51.5124, lon: -0.1206 },
    },
  ];
}

export function mockStopDetail(id: string): StopPlace {
  return (
    [...mockSearchResults(""), ...mockNearbyStops()].find((place) => place.id === id) ?? {
      id,
      name: "Selected London stop",
      modes: ["bus"],
      indicator: "Stop",
      lines: ["15", "26"],
      coordinates: anchor,
    }
  );
}

export function mockArrivals(id: string): ArrivalPrediction[] {
  return [
    {
      id: `${id}-1`,
      lineId: "88",
      lineName: "88",
      destinationName: "Camden Town",
      expectedArrival: new Date(Date.now() + 180_000).toISOString(),
      platformName: "Stop N",
      towards: "Northbound",
      stationName: "Trafalgar Square",
      timeToStation: 180,
      modeName: "bus",
    },
    {
      id: `${id}-2`,
      lineId: "88",
      lineName: "88",
      destinationName: "Camden Town",
      expectedArrival: new Date(Date.now() + 420_000).toISOString(),
      platformName: "Stop N",
      towards: "Northbound",
      stationName: "Trafalgar Square",
      timeToStation: 420,
      modeName: "bus",
    },
    {
      id: `${id}-3`,
      lineId: "12",
      lineName: "12",
      destinationName: "Oxford Circus",
      expectedArrival: new Date(Date.now() + 240_000).toISOString(),
      platformName: "Stop N",
      stationName: "Trafalgar Square",
      timeToStation: 240,
      modeName: "bus",
    },
  ];
}

export function mockLineStatus(): LineStatusEntry[] {
  return [
    {
      id: "victoria",
      lineId: "victoria",
      lineName: "Victoria",
      modeName: "tube",
      severity: "Good Service",
      statusClass: "good",
      details: ["No reported issues."],
    },
    {
      id: "district",
      lineId: "district",
      lineName: "District",
      modeName: "tube",
      severity: "Minor Delays",
      statusClass: "warning",
      details: ["Minor delays between Earl's Court and Wimbledon."],
      disruptionSummary: "Signal checks at Parsons Green.",
    },
    {
      id: "bus",
      lineId: "bus",
      lineName: "Bus network",
      modeName: "bus",
      severity: "Good Service",
      statusClass: "good",
      details: ["The wider network is operating normally."],
    },
  ];
}

export function mockJourneyResults(query: PlannerQuery): JourneyResult[] {
  return [
    {
      id: `${query.from}-${query.to}-1`,
      durationMinutes: 28,
      departureTime: new Date().toISOString(),
      arrivalTime: new Date(Date.now() + 28 * 60_000).toISOString(),
      fareText: "Off-peak from £2.80",
      interchangeCount: 1,
      disruptions: [],
      legs: [
        {
          id: "walk-1",
          mode: "walking",
          instruction: `Walk to ${query.fromName ?? query.from}`,
          departureTime: new Date().toISOString(),
          arrivalTime: new Date(Date.now() + 4 * 60_000).toISOString(),
          durationMinutes: 4,
          departurePoint: {
            id: "from",
            name: query.fromName ?? query.from,
            modes: ["walking"],
            lines: [],
            coordinates: { lat: 51.5074, lon: -0.1278 },
          },
          arrivalPoint: {
            id: "stn-1",
            name: "Charing Cross Station",
            modes: ["tube", "national-rail"],
            lines: ["Bakerloo", "Northern"],
            coordinates: { lat: 51.5070, lon: -0.1247 },
          },
          path: [
            { lat: 51.5074, lon: -0.1278 },
            { lat: 51.5070, lon: -0.1247 },
          ],
          disruptions: [],
          isWalking: true,
          accessibilityWarnings: [],
        },
        {
          id: "tube-1",
          mode: "tube",
          instruction: "Take the Bakerloo line southbound",
          departureTime: new Date(Date.now() + 5 * 60_000).toISOString(),
          arrivalTime: new Date(Date.now() + 19 * 60_000).toISOString(),
          durationMinutes: 14,
          departurePoint: {
            id: "stn-1",
            name: "Charing Cross Station",
            modes: ["tube"],
            lines: ["Bakerloo"],
            coordinates: { lat: 51.5070, lon: -0.1247 },
          },
          arrivalPoint: {
            id: "stn-2",
            name: "Waterloo Underground Station",
            modes: ["tube"],
            lines: ["Bakerloo", "Jubilee", "Northern"],
            coordinates: { lat: 51.5036, lon: -0.1143 },
          },
          path: [
            { lat: 51.5070, lon: -0.1247 },
            { lat: 51.5052, lon: -0.1208 },
            { lat: 51.5036, lon: -0.1143 },
          ],
          lineName: "Bakerloo",
          routeName: "Southbound",
          disruptions: [],
          isWalking: false,
          accessibilityWarnings: [],
        },
        {
          id: "walk-2",
          mode: "walking",
          instruction: `Walk to ${query.toName ?? query.to}`,
          departureTime: new Date(Date.now() + 19 * 60_000).toISOString(),
          arrivalTime: new Date(Date.now() + 28 * 60_000).toISOString(),
          durationMinutes: 9,
          departurePoint: {
            id: "stn-2",
            name: "Waterloo Underground Station",
            modes: ["walking"],
            lines: [],
            coordinates: { lat: 51.5036, lon: -0.1143 },
          },
          arrivalPoint: {
            id: "to",
            name: query.toName ?? query.to,
            modes: ["walking"],
            lines: [],
            coordinates: { lat: 51.501, lon: -0.107 },
          },
          path: [
            { lat: 51.5036, lon: -0.1143 },
            { lat: 51.501, lon: -0.107 },
          ],
          disruptions: [],
          isWalking: true,
          accessibilityWarnings: [],
        },
      ],
    },
    {
      id: `${query.from}-${query.to}-2`,
      durationMinutes: 34,
      departureTime: new Date(Date.now() + 3 * 60_000).toISOString(),
      arrivalTime: new Date(Date.now() + 37 * 60_000).toISOString(),
      fareText: "Bus + walk from £1.75",
      interchangeCount: 0,
      disruptions: ["Busier than usual around Waterloo Road."],
      legs: [
        {
          id: "bus-1",
          mode: "bus",
          instruction: "Take the 176 towards Penge",
          departureTime: new Date(Date.now() + 3 * 60_000).toISOString(),
          arrivalTime: new Date(Date.now() + 23 * 60_000).toISOString(),
          durationMinutes: 20,
          departurePoint: {
            id: "from",
            name: query.fromName ?? query.from,
            modes: ["bus"],
            lines: ["176"],
            coordinates: { lat: 51.5074, lon: -0.1278 },
          },
          arrivalPoint: {
            id: "stop-waterloo",
            name: "Waterloo Road / Waterloo Station",
            modes: ["bus"],
            lines: ["176", "68"],
            coordinates: { lat: 51.5034, lon: -0.1118 },
          },
          path: [
            { lat: 51.5074, lon: -0.1278 },
            { lat: 51.5054, lon: -0.1219 },
            { lat: 51.5034, lon: -0.1118 },
          ],
          lineName: "176",
          routeName: "Penge",
          disruptions: ["Traffic is slower than usual near Aldwych."],
          isWalking: false,
          accessibilityWarnings: [],
        },
        {
          id: "walk-3",
          mode: "walking",
          instruction: `Walk to ${query.toName ?? query.to}`,
          departureTime: new Date(Date.now() + 23 * 60_000).toISOString(),
          arrivalTime: new Date(Date.now() + 37 * 60_000).toISOString(),
          durationMinutes: 14,
          departurePoint: {
            id: "stop-waterloo",
            name: "Waterloo Road / Waterloo Station",
            modes: ["walking"],
            lines: [],
            coordinates: { lat: 51.5034, lon: -0.1118 },
          },
          arrivalPoint: {
            id: "to",
            name: query.toName ?? query.to,
            modes: ["walking"],
            lines: [],
            coordinates: { lat: 51.501, lon: -0.107 },
          },
          path: [
            { lat: 51.5034, lon: -0.1118 },
            { lat: 51.501, lon: -0.107 },
          ],
          disruptions: [],
          isWalking: true,
          accessibilityWarnings: ["This route includes street crossings."],
        },
      ],
    },
  ];
}

export function mockStopDiscovery(query: string): StopDiscoveryResult {
  const resolvedPlace: StopPlace = {
    id: "HUBDEMO",
    name: query.trim() || "Central London",
    modes: ["tube", "bus", "dlr"],
    lines: ["Jubilee", "DLR", "135", "277"],
    lineIds: ["jubilee", "dlr", "135", "277"],
    coordinates: { lat: 51.5038, lon: -0.0194 },
  };
  const arrivals = mockArrivals("demo");

  return {
    query,
    resolvedPlace,
    ambiguous: true,
    matchedAreas: [
      {
        ...resolvedPlace,
        rank: 1,
      },
      {
        id: "PIERDEMO",
        name: `${query.trim() || "Canary Wharf"} Pier`,
        modes: ["river-bus"],
        lines: ["RB1"],
        lineIds: ["rb1"],
        coordinates: { lat: 51.5057, lon: -0.0285 },
        rank: 2,
      },
    ],
    nodes: [
      {
        id: "940GZZLUCYF",
        name: "Canary Wharf Underground Station",
        modes: ["tube"],
        lines: ["Jubilee"],
        lineIds: ["jubilee"],
        coordinates: { lat: 51.5035, lon: -0.0182 },
        groupId: "underground-light-rail",
        groupLabel: "Underground / light rail",
        distanceFromSearch: 120,
        liveArrivals: arrivals.slice(0, 2),
        lineStatuses: [
          {
            id: "jubilee",
            lineId: "jubilee",
            lineName: "Jubilee",
            modeName: "tube",
            severity: "Good Service",
            statusClass: "good",
            details: ["No reported issues."],
          },
        ],
      },
      {
        id: "910GCANWHRF",
        name: "Canary Wharf",
        modes: ["elizabeth-line"],
        lines: ["Elizabeth line"],
        lineIds: ["elizabeth"],
        coordinates: { lat: 51.5063, lon: -0.0188 },
        groupId: "rail",
        groupLabel: "Elizabeth line / rail",
        distanceFromSearch: 290,
        liveArrivals: [],
        lineStatuses: [
          {
            id: "elizabeth",
            lineId: "elizabeth",
            lineName: "Elizabeth line",
            modeName: "elizabeth-line",
            severity: "Good Service",
            statusClass: "good",
            details: ["Trains are operating normally."],
          },
        ],
      },
      {
        id: "490G000917",
        name: "Canary Wharf Station",
        modes: ["bus"],
        indicator: "Stop M",
        stopLetter: "M",
        lines: ["135", "277", "D7"],
        lineIds: ["135", "277", "d7"],
        coordinates: { lat: 51.5028, lon: -0.0198 },
        groupId: "bus",
        groupLabel: "Bus",
        distanceFromSearch: 150,
        liveArrivals: arrivals,
        lineStatuses: [],
      },
      {
        id: "930GCAW",
        name: "Canary Wharf Pier",
        modes: ["river-bus"],
        lines: ["RB1"],
        lineIds: ["rb1"],
        coordinates: { lat: 51.5057, lon: -0.0285 },
        groupId: "ferry",
        groupLabel: "Ferry",
        distanceFromSearch: 690,
        liveArrivals: [],
        lineStatuses: [],
      },
    ],
  };
}

export function mockLineSequence(lineId: string, direction?: string): { lineId: string; lineName: string; direction?: string; path: Coordinates[] } {
  return {
    lineId,
    lineName: lineId.toUpperCase(),
    direction,
    path: [
      { lat: 51.5074, lon: -0.1278 },
      { lat: 51.5059, lon: -0.1216 },
      { lat: 51.5036, lon: -0.1143 },
    ],
  };
}
