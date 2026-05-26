import { describe, expect, it } from "vitest";

import { getContrastTextColor, getLineStyle, getMarkerStyle, getTransportColor } from "@/lib/tfl/colors";

describe("TfL color helpers", () => {
  it("prefers line colors over parent mode colors", () => {
    expect(getTransportColor("tube", "Jubilee")).toBe("#A0A5A9");
    expect(getTransportColor("tube", "Victoria")).toBe("#0098D4");
  });

  it("falls back to mode colors when no line color is known", () => {
    expect(getTransportColor("bus", "277")).toBe("#DC241F");
    expect(getTransportColor("river-bus")).toBe("#039BE5");
  });

  it("returns contrast-safe text colors", () => {
    expect(getContrastTextColor("#FFD300")).toBe("#111827");
    expect(getContrastTextColor("#0019A8")).toBe("#FFFFFF");
  });

  it("styles walking and cycling lines distinctly", () => {
    expect(getLineStyle("walking").dashArray).toBe("7 9");
    expect(getLineStyle("cycle").color).toBe("#5FB526");
  });

  it("adds a multi-line badge to markers when several lines are present", () => {
    expect(getMarkerStyle("tube", "Jubilee", { lineNames: ["Jubilee", "Central"], selected: true }).badgeLabel).toBe("+1");
  });
});
