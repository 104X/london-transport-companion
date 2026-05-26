import type { LineStatusEntry } from "@/types/app";

export interface StatusSection {
  id: string;
  label: string;
  entries: LineStatusEntry[];
}

const RAIL_MODES = new Set(["tube", "overground", "dlr", "elizabeth-line", "tram", "national-rail"]);
const BUS_MODES = new Set(["bus"]);
const FERRY_MODES = new Set(["river-bus", "river"]);

const severityRank: Record<LineStatusEntry["statusClass"], number> = {
  danger: 0,
  warning: 1,
  info: 2,
  good: 3,
};

function normalizeText(value?: string) {
  return (value ?? "").trim().toLowerCase();
}

export function statusGroupId(modeName: string) {
  const normalized = normalizeText(modeName);

  if (RAIL_MODES.has(normalized)) {
    return "underground-rail";
  }

  if (BUS_MODES.has(normalized)) {
    return "bus";
  }

  if (FERRY_MODES.has(normalized)) {
    return "ferry";
  }

  return "other";
}

export function statusGroupLabel(groupId: string) {
  switch (groupId) {
    case "underground-rail":
      return "Underground & rail";
    case "bus":
      return "Bus";
    case "ferry":
      return "Ferry & river";
    default:
      return "Other";
  }
}

export function sortStatusEntries(entries: LineStatusEntry[]) {
  return [...entries].sort((left, right) => {
    const severityDifference = severityRank[left.statusClass] - severityRank[right.statusClass];
    if (severityDifference !== 0) {
      return severityDifference;
    }

    return left.lineName.localeCompare(right.lineName);
  });
}

export function filterStatusEntries(entries: LineStatusEntry[], query: string) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) {
    return entries;
  }

  return entries.filter((entry) =>
    [entry.lineName, entry.modeName, entry.severity, entry.disruptionSummary, ...entry.details]
      .filter(Boolean)
      .some((value) => normalizeText(value).includes(normalizedQuery)),
  );
}

export function buildStatusSections(entries: LineStatusEntry[]) {
  const grouped = entries.reduce<Map<string, LineStatusEntry[]>>((map, entry) => {
    const groupId = statusGroupId(entry.modeName);
    const current = map.get(groupId) ?? [];
    current.push(entry);
    map.set(groupId, current);
    return map;
  }, new Map());

  const sectionOrder = ["underground-rail", "bus", "ferry", "other"];

  return sectionOrder
    .map<StatusSection | null>((groupId) => {
      const groupEntries = grouped.get(groupId) ?? [];
      if (groupEntries.length === 0) {
        return null;
      }

      return {
        id: groupId,
        label: statusGroupLabel(groupId),
        entries: sortStatusEntries(groupEntries),
      };
    })
    .filter((section): section is StatusSection => Boolean(section));
}
