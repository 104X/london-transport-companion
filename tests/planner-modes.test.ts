import { describe, expect, it } from "vitest";

import { mapPlannerSelectionToApiModes, restorePlannerSelectionFromApiModes } from "@/lib/tfl/constants";

describe("planner mode categories", () => {
  it("maps broad categories to the expected TfL modes", () => {
    expect(
      mapPlannerSelectionToApiModes(["underground-rail", "bus", "ferry", "cycling"], [
        "tube",
        "dlr",
        "overground",
        "elizabeth-line",
        "tram",
      ]),
    ).toEqual([
      "tube",
      "dlr",
      "overground",
      "elizabeth-line",
      "tram",
      "bus",
      "river-bus",
      "cycle",
      "walking",
    ]);
  });

  it("supports advanced rail-only refinement", () => {
    expect(mapPlannerSelectionToApiModes(["underground-rail"], ["tube", "dlr"])).toEqual([
      "tube",
      "dlr",
      "walking",
    ]);
  });

  it("restores saved api modes back into broad categories", () => {
    expect(restorePlannerSelectionFromApiModes(["tube", "elizabeth-line", "bus", "walking"])).toEqual({
      categories: ["underground-rail", "bus"],
      railModes: ["tube", "elizabeth-line"],
    });
  });

  it("keeps backward compatibility with older river mode values", () => {
    expect(restorePlannerSelectionFromApiModes(["river", "walking"])).toEqual({
      categories: ["ferry"],
      railModes: [],
    });
  });
});
