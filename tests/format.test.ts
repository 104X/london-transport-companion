import { describe, expect, it } from "vitest";

import { formatArrivalCountdown, formatDistanceMeters, formatMinutes, formatModes } from "@/lib/utils/format";

describe("format helpers", () => {
  it("formats minute labels", () => {
    expect(formatMinutes(0.5)).toBe("<1 min");
    expect(formatMinutes(14.2)).toBe("14 min");
  });

  it("formats arrival countdowns", () => {
    expect(
      formatArrivalCountdown({
        id: "1",
        lineId: "12",
        lineName: "12",
        destinationName: "Oxford Circus",
        expectedArrival: new Date().toISOString(),
        timeToStation: 45,
      }),
    ).toBe("45s");
  });

  it("formats transport modes for display", () => {
    expect(formatModes(["elizabeth-line", "river-bus"])).toBe("Elizabeth Line, River Bus");
  });

  it("formats stop distances for area cards", () => {
    expect(formatDistanceMeters(280)).toBe("280m");
    expect(formatDistanceMeters(1450)).toBe("1.4 km");
  });
});
