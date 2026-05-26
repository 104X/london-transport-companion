import { describe, expect, it } from "vitest";

import { isCoordinateQuery, rankStopSearchMatches, toJourneySearchTarget } from "@/lib/tfl/location-resolver";
import {
  normalizeArrivals,
  normalizeJourneyResults,
  normalizeLineSequence,
  normalizeLineStatuses,
  normalizeStopRoutes,
} from "@/lib/tfl/normalizers";

describe("TfL normalizers", () => {
  it("sorts arrivals by time to station", () => {
    const arrivals = normalizeArrivals([
      {
        id: "late",
        lineId: "88",
        lineName: "88",
        destinationName: "Camden Town",
        timeToStation: 500,
        expectedArrival: new Date(Date.now() + 500_000).toISOString(),
      },
      {
        id: "soon",
        lineId: "12",
        lineName: "12",
        destinationName: "Oxford Circus",
        timeToStation: 60,
        expectedArrival: new Date(Date.now() + 60_000).toISOString(),
      },
    ]);

    expect(arrivals[0]?.id).toBe("soon");
  });

  it("maps line severity into display classes", () => {
    const status = normalizeLineStatuses([
      {
        id: "victoria",
        name: "Victoria",
        modeName: "tube",
        lineStatuses: [{ statusSeverityDescription: "Severe Delays", reason: "Signal failure" }],
      },
    ]);

    expect(status[0]?.statusClass).toBe("danger");
  });

  it("builds journey legs into a UI-friendly structure", () => {
    const journeys = normalizeJourneyResults({
      journeys: [
        {
          duration: 12,
          startDateTime: "2026-05-26T08:00:00.000Z",
          arrivalDateTime: "2026-05-26T08:12:00.000Z",
          legs: [
            {
              id: "leg-1",
              duration: 12,
              departureTime: "2026-05-26T08:00:00.000Z",
              arrivalTime: "2026-05-26T08:12:00.000Z",
              instruction: { summary: "Take the tube" },
              mode: { id: "tube", name: "tube" },
              departurePoint: { id: "a", commonName: "A", lat: 51.5, lon: -0.1 },
              arrivalPoint: { id: "b", commonName: "B", lat: 51.51, lon: -0.11 },
              path: {
                lineString: "[[51.5,-0.1],[51.505,-0.105],[51.51,-0.11]]",
                stopPoints: [
                  { id: "a", commonName: "A", lat: 51.5, lon: -0.1 },
                  { id: "b", commonName: "B", lat: 51.51, lon: -0.11 },
                ],
              },
              routeOptions: [{ name: "Jubilee" }],
            },
          ],
        },
      ],
    });

    expect(journeys[0]?.legs[0]?.path).toHaveLength(3);
    expect(journeys[0]?.durationMinutes).toBe(12);
    expect(journeys[0]?.legs[0]?.lineName).toBe("Jubilee");
  });

  it("infers a canonical line name from instruction text when line options are missing", () => {
    const journeys = normalizeJourneyResults({
      journeys: [
        {
          duration: 3,
          legs: [
            {
              id: "leg-2",
              duration: 3,
              departureTime: "2026-05-26T08:00:00.000Z",
              arrivalTime: "2026-05-26T08:03:00.000Z",
              instruction: { summary: "Circle line to Westminster" },
              mode: { id: "tube", name: "tube" },
              departurePoint: { id: "a", commonName: "A", lat: 51.5, lon: -0.1 },
              arrivalPoint: { id: "b", commonName: "B", lat: 51.51, lon: -0.11 },
              path: {
                lineString: "[[51.5,-0.1],[51.505,-0.105],[51.51,-0.11]]",
              },
            },
          ],
        },
      ],
    });

    expect(journeys[0]?.legs[0]?.lineName).toBe("Circle");
  });

  it("parses line route sequence geometry into map coordinates", () => {
    const sequence = normalizeLineSequence({
      lineId: "jubilee",
      lineName: "Jubilee",
      direction: "inbound",
      lineStrings: ["[[[-0.003458,51.541806],[0.005055,51.528136],[-0.018246,51.503488]]]"],
    });

    expect(sequence.path[0]).toEqual({ lat: 51.541806, lon: -0.003458 });
    expect(sequence.path).toHaveLength(3);
  });

  it("prefers interchange hubs when resolving broad journey searches", () => {
    const ranked = rankStopSearchMatches([
      {
        id: "490008660N",
        name: "Victoria Station / Buckingham Palace Road",
        modes: ["bus"],
        lines: ["11"],
        coordinates: { lat: 51.4957, lon: -0.1442 },
      },
      {
        id: "HUBVIC",
        name: "Victoria",
        modes: ["tube", "national-rail"],
        lines: ["Victoria", "District"],
        coordinates: { lat: 51.4965, lon: -0.1447 },
      },
      {
        id: "HUBRVC",
        name: "Royal Victoria",
        modes: ["dlr", "bus"],
        lines: ["DLR"],
        coordinates: { lat: 51.50934, lon: 0.018505 },
      },
    ], "Victoria");

    expect(ranked[0]?.id).toBe("HUBVIC");
    expect(toJourneySearchTarget(ranked[0])).toBe("51.4965,-0.1447");
  });

  it("recognises coordinate journey queries", () => {
    expect(isCoordinateQuery("51.5074,-0.1278")).toBe(true);
    expect(isCoordinateQuery("Victoria")).toBe(false);
  });

  it("deduplicates repeated stop routes", () => {
    const routes = normalizeStopRoutes([
      {
        lineId: "piccadilly",
        lineName: "Piccadilly",
        direction: "inbound",
        destinationName: "Cockfosters Underground Station",
      },
      {
        lineId: "piccadilly",
        lineName: "Piccadilly",
        direction: "inbound",
        destinationName: "Cockfosters Underground Station",
      },
    ]);

    expect(routes).toHaveLength(1);
  });
});
