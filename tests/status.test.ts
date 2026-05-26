import { describe, expect, it } from "vitest";

import { buildStatusSections, filterStatusEntries, sortStatusEntries } from "@/lib/tfl/status";
import type { LineStatusEntry } from "@/types/app";

const sampleEntries: LineStatusEntry[] = [
  {
    id: "bus-good",
    lineId: "bus",
    lineName: "Bus network",
    modeName: "bus",
    severity: "Good Service",
    statusClass: "good",
    details: ["All clear"],
  },
  {
    id: "jubilee-warning",
    lineId: "jubilee",
    lineName: "Jubilee",
    modeName: "tube",
    severity: "Minor Delays",
    statusClass: "warning",
    details: ["Signal issue"],
  },
  {
    id: "river-danger",
    lineId: "river-bus",
    lineName: "River Bus",
    modeName: "river-bus",
    severity: "Severe Delays",
    statusClass: "danger",
    details: ["High tide"],
  },
  {
    id: "district-danger",
    lineId: "district",
    lineName: "District",
    modeName: "tube",
    severity: "Severe Delays",
    statusClass: "danger",
    details: ["Track fault"],
  },
];

describe("status helpers", () => {
  it("sorts severe issues before good service", () => {
    const sorted = sortStatusEntries(sampleEntries);
    expect(sorted.map((entry) => entry.id)).toEqual([
      "district-danger",
      "river-danger",
      "jubilee-warning",
      "bus-good",
    ]);
  });

  it("groups underground and rail first, then bus", () => {
    const sections = buildStatusSections(sampleEntries);
    expect(sections.map((section) => section.id)).toEqual(["underground-rail", "bus", "ferry"]);
    expect(sections[0]?.entries[0]?.lineName).toBe("District");
  });

  it("filters by line, severity, and detail text", () => {
    expect(filterStatusEntries(sampleEntries, "jubilee")).toHaveLength(1);
    expect(filterStatusEntries(sampleEntries, "high tide")).toHaveLength(1);
    expect(filterStatusEntries(sampleEntries, "good service")).toHaveLength(1);
  });
});
