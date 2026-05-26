export const PLANNER_RAIL_MODE_OPTIONS = [
  { label: "Tube", uiValue: "tube", apiValue: "tube" },
  { label: "DLR", uiValue: "dlr", apiValue: "dlr" },
  { label: "Overground", uiValue: "overground", apiValue: "overground" },
  { label: "Elizabeth line", uiValue: "elizabeth-line", apiValue: "elizabeth-line" },
  { label: "Tram", uiValue: "tram", apiValue: "tram" },
] as const;

export const PLANNER_MODE_CATEGORIES = [
  {
    label: "Underground & rail",
    uiValue: "underground-rail",
    colorMode: "tube",
    apiModes: PLANNER_RAIL_MODE_OPTIONS.map((option) => option.apiValue),
  },
  {
    label: "Bus",
    uiValue: "bus",
    colorMode: "bus",
    apiModes: ["bus"],
  },
  {
    label: "Ferry",
    uiValue: "ferry",
    colorMode: "river-bus",
    apiModes: ["river-bus"],
  },
  {
    label: "Cycling",
    uiValue: "cycling",
    colorMode: "cycle",
    apiModes: ["cycle"],
  },
] as const;

export type PlannerModeCategory = (typeof PLANNER_MODE_CATEGORIES)[number]["uiValue"];
export type PlannerRailMode = (typeof PLANNER_RAIL_MODE_OPTIONS)[number]["uiValue"];

export function mapPlannerSelectionToApiModes(categories: PlannerModeCategory[], railModes: PlannerRailMode[]) {
  const apiModes = new Set<string>();

  categories.forEach((category) => {
    if (category === "underground-rail") {
      const activeRailModes = railModes.length > 0 ? railModes : PLANNER_RAIL_MODE_OPTIONS.map((option) => option.uiValue);
      activeRailModes.forEach((mode) => {
        const option = PLANNER_RAIL_MODE_OPTIONS.find((item) => item.uiValue === mode);
        if (option) {
          apiModes.add(option.apiValue);
        }
      });
      return;
    }

    const option = PLANNER_MODE_CATEGORIES.find((item) => item.uiValue === category);
    option?.apiModes.forEach((mode) => apiModes.add(mode));
  });

  if (apiModes.size > 0) {
    apiModes.add("walking");
  }

  return Array.from(apiModes);
}

export function restorePlannerSelectionFromApiModes(apiModes?: string[]) {
  const normalized = new Set(apiModes ?? []);
  const categories: PlannerModeCategory[] = [];
  const railModes: PlannerRailMode[] = [];

  const hasRail = PLANNER_RAIL_MODE_OPTIONS.some((option) => normalized.has(option.apiValue));
  if (hasRail) {
    categories.push("underground-rail");
    PLANNER_RAIL_MODE_OPTIONS.forEach((option) => {
      if (normalized.has(option.apiValue)) {
        railModes.push(option.uiValue);
      }
    });
  }

  if (normalized.has("bus")) {
    categories.push("bus");
  }

  if (normalized.has("river") || normalized.has("river-bus")) {
    categories.push("ferry");
  }

  if (normalized.has("cycle")) {
    categories.push("cycling");
  }

  return { categories, railModes };
}

export const STATUS_MODES = [
  "tube",
  "bus",
  "overground",
  "dlr",
  "elizabeth-line",
  "tram",
  "river-bus",
] as const;

export const ACCESSIBILITY_OPTIONS = [
  { value: "NoEscalators", label: "Avoid escalators" },
  { value: "NoElevators", label: "Avoid lifts" },
  { value: "StepFreeToVehicle", label: "Step-free to vehicle" },
] as const;

export const DEFAULT_STOP_TYPES = [
  "NaptanMetroStation",
  "NaptanRailStation",
  "NaptanPublicBusCoachTram",
  "TransportInterchange",
] as const;
