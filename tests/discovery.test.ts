import { describe, expect, it } from "vitest";

import { lineStatusesForNode, sortMatchedAreas, transportGroupForModes } from "@/lib/tfl/discovery";
import type { LineStatusEntry, StopPlace } from "@/types/app";

describe("stop discovery helpers", () => {
  it("groups Elizabeth line and rail separately from tube-style modes", () => {
    expect(transportGroupForModes(["tube"])).toEqual({
      id: "underground-light-rail",
      label: "Underground / light rail",
    });
    expect(transportGroupForModes(["elizabeth-line"])).toEqual({
      id: "rail",
      label: "Elizabeth line / rail",
    });
  });

  it("ranks matched areas by distance from the resolved center", () => {
    const areas = sortMatchedAreas(
      [
        {
          id: "a",
          name: "Far stop",
          modes: ["bus"],
          lines: [],
          coordinates: { lat: 51.52, lon: -0.12 },
        },
        {
          id: "b",
          name: "Near stop",
          modes: ["tube"],
          lines: [],
          coordinates: { lat: 51.5002, lon: -0.101 },
        },
      ],
      { lat: 51.5, lon: -0.1 },
    );

    expect(areas[0]?.id).toBe("b");
    expect(areas[1]?.id).toBe("a");
  });

  it("maps node line ids onto matching line statuses", () => {
    const place: StopPlace = {
      id: "stop",
      name: "Stop",
      modes: ["tube"],
      lines: ["Jubilee"],
      lineIds: ["jubilee"],
      coordinates: { lat: 51.5, lon: -0.1 },
    };
    const statuses = new Map<string, LineStatusEntry>([
      [
        "jubilee",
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
    ]);

    expect(lineStatusesForNode(place, statuses)[0]?.lineName).toBe("Jubilee");
  });
});
