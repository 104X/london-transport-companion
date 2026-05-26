const NEUTRAL_FALLBACK = "#64748B";

export const modeColorMap = {
  tube: "#0019A8",
  bus: "#DC241F",
  dlr: "#00AFAD",
  "elizabeth-line": "#60399E",
  overground: "#FA7B05",
  tram: "#5FB526",
  "river-bus": "#039BE5",
} as const;

export const lineColorMap = {
  Bakerloo: "#B36305",
  Central: "#E32017",
  Circle: "#FFD300",
  District: "#00782A",
  "Hammersmith & City": "#F3A9BB",
  Jubilee: "#A0A5A9",
  Metropolitan: "#9B0056",
  Northern: "#000000",
  Piccadilly: "#003688",
  Victoria: "#0098D4",
  "Waterloo & City": "#95CDBA",
  Lioness: "#FAA61A",
  Mildmay: "#437EC1",
  Windrush: "#ED1B24",
  Weaver: "#823A62",
  Suffragette: "#5BBD72",
  Liberty: "#5D6061",
} as const;

const modeAliases: Record<string, keyof typeof modeColorMap> = {
  "london underground": "tube",
  underground: "tube",
  tube: "tube",
  bus: "bus",
  dlr: "dlr",
  "docklands light railway": "dlr",
  "elizabeth line": "elizabeth-line",
  elizabeth: "elizabeth-line",
  "elizabeth-line": "elizabeth-line",
  overground: "overground",
  "london overground": "overground",
  tram: "tram",
  trams: "tram",
  river: "river-bus",
  ferry: "river-bus",
  "river bus": "river-bus",
  "river-bus": "river-bus",
};

const lineAliases: Record<string, keyof typeof lineColorMap> = {
  bakerloo: "Bakerloo",
  central: "Central",
  circle: "Circle",
  district: "District",
  "hammersmith city": "Hammersmith & City",
  "hammersmith and city": "Hammersmith & City",
  "hammersmith & city": "Hammersmith & City",
  jubilee: "Jubilee",
  metropolitan: "Metropolitan",
  northern: "Northern",
  piccadilly: "Piccadilly",
  victoria: "Victoria",
  "waterloo city": "Waterloo & City",
  "waterloo and city": "Waterloo & City",
  "waterloo & city": "Waterloo & City",
  lioness: "Lioness",
  "lioness line": "Lioness",
  mildmay: "Mildmay",
  "mildmay line": "Mildmay",
  windrush: "Windrush",
  "windrush line": "Windrush",
  weaver: "Weaver",
  "weaver line": "Weaver",
  suffragette: "Suffragette",
  "suffragette line": "Suffragette",
  liberty: "Liberty",
  "liberty line": "Liberty",
};

function normalizeKey(value?: string) {
  return (value ?? "")
    .toLowerCase()
    .replace(/line$/g, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hexToRgb(hex: string) {
  const normalized = hex.replace("#", "");
  const expanded =
    normalized.length === 3
      ? normalized
          .split("")
          .map((value) => `${value}${value}`)
          .join("")
      : normalized;

  const value = Number.parseInt(expanded, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function relativeLuminance(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  const [red, green, blue] = [r, g, b].map((channel) => {
    const normalized = channel / 255;
    return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function getContrastTextColor(hex: string) {
  return relativeLuminance(hex) > 0.45 ? "#111827" : "#FFFFFF";
}

export function withAlpha(hex: string, alpha: number) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function resolveModeKey(mode?: string) {
  return modeAliases[normalizeKey(mode)];
}

function resolveLineKey(lineName?: string) {
  return lineAliases[normalizeKey(lineName)];
}

export function canonicalLineName(lineName?: string) {
  const resolvedLine = resolveLineKey(lineName);
  return resolvedLine ? resolvedLine : undefined;
}

export function findLineNameInText(text?: string) {
  if (!text) {
    return undefined;
  }

  const normalizedText = normalizeKey(text);
  const bestAlias = Object.keys(lineAliases)
    .sort((left, right) => right.length - left.length)
    .find((alias) => normalizedText.includes(alias));

  return bestAlias ? lineAliases[bestAlias] : undefined;
}

export function getTransportColor(mode?: string, lineName?: string) {
  const resolvedLine = canonicalLineName(lineName);
  if (resolvedLine) {
    return lineColorMap[resolvedLine];
  }

  const resolvedMode = resolveModeKey(mode);
  if (resolvedMode) {
    return modeColorMap[resolvedMode];
  }

  return NEUTRAL_FALLBACK;
}

export function findSpecificLine(lineNames: string[] = []) {
  return lineNames.map((lineName) => canonicalLineName(lineName)).find(Boolean);
}

export function getTransportTint(mode?: string, lineName?: string, alpha = 0.12) {
  return withAlpha(getTransportColor(mode, lineName), alpha);
}

export function getTransportSurfaceStyle(mode?: string, lineName?: string, options?: { selected?: boolean }) {
  const color = getTransportColor(mode, lineName);
  return {
    color,
    borderColor: withAlpha(color, options?.selected ? 0.7 : 0.38),
    backgroundColor: withAlpha(color, options?.selected ? 0.14 : 0.08),
    accentColor: color,
    textColor: getContrastTextColor(color),
    softTextColor: color,
  };
}

export function getMarkerStyle(
  mode?: string,
  lineName?: string,
  options?: { selected?: boolean; lineNames?: string[] },
) {
  const fillColor = getTransportColor(mode, lineName);
  const textColor = getContrastTextColor(fillColor);
  const lightFill = textColor === "#111827";
  const multiLineCount = options?.lineNames?.filter(Boolean).length ?? 0;

  return {
    fillColor,
    textColor,
    borderColor: lightFill ? "#1F2937" : "#FFFFFF",
    outlineColor: withAlpha(fillColor, options?.selected ? 0.42 : 0.24),
    size: options?.selected ? 28 : 22,
    borderWidth: options?.selected ? 3 : 2,
    badgeLabel: multiLineCount > 1 ? `+${multiLineCount - 1}` : undefined,
    badgeColor: "#0F172A",
    badgeTextColor: "#FFFFFF",
  };
}

export function getLineStyle(mode?: string, lineName?: string) {
  if (resolveModeKey(mode) === "bus") {
    return {
      color: getTransportColor(mode, lineName),
      casingColor: withAlpha("#111827", 0.18),
      weight: 5,
      casingWeight: 8,
      opacity: 0.92,
    };
  }

  if (normalizeKey(mode) === "walking") {
    return {
      color: "#6B7280",
      casingColor: withAlpha("#F8FAFC", 0.32),
      weight: 4,
      casingWeight: 7,
      opacity: 0.9,
      dashArray: "7 9",
    };
  }

  if (normalizeKey(mode) === "cycle" || normalizeKey(mode) === "cycling") {
    return {
      color: "#5FB526",
      casingColor: withAlpha("#0F172A", 0.22),
      weight: 4,
      casingWeight: 7,
      opacity: 0.92,
      dashArray: "10 6",
    };
  }

  return {
    color: getTransportColor(mode, lineName),
    casingColor: withAlpha("#111827", 0.2),
    weight: 5,
    casingWeight: 8,
    opacity: 0.94,
  };
}
