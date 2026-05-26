#!/usr/bin/env node

const BASE_URL = "https://api.tfl.gov.uk";

function requireAppKey() {
  const appKey = process.env.TFL_APP_KEY?.trim();

  if (!appKey) {
    throw new Error("Missing TFL_APP_KEY environment variable.");
  }

  return appKey;
}

function buildUrl(pathname, query = {}) {
  const url = new URL(pathname, BASE_URL);
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") {
      continue;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        params.append(key, String(item));
      }
      continue;
    }

    params.set(key, String(value));
  }

  params.set("app_key", requireAppKey());
  url.search = params.toString();
  return url;
}

async function tflFetch(pathname, query) {
  const url = buildUrl(pathname, query);
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`TfL API request failed (${response.status} ${response.statusText})${body ? `: ${body}` : ""}`);
  }

  return response.json();
}

function summarizeLineStatuses(lineStatuses) {
  const statuses = Array.isArray(lineStatuses) ? lineStatuses : [];

  return {
    lineStatus: statuses.map((status) => status?.statusSeverityDescription).filter(Boolean),
    disruptions: statuses.map((status) => status?.reason).filter(Boolean),
  };
}

async function getTubeStatus() {
  const payload = await tflFetch("/Line/Mode/tube/Status");

  return payload.map((line) => {
    const { lineStatus, disruptions } = summarizeLineStatuses(line.lineStatuses);

    return {
      id: line.id ?? null,
      name: line.name ?? null,
      lineStatus,
      disruptions,
    };
  });
}

function rankStopMatch(match, stopName) {
  const query = stopName.trim().toLowerCase();
  const name = match?.name?.trim().toLowerCase() ?? "";
  const modes = Array.isArray(match?.modes) ? match.modes : [];

  let score = 3;

  if (name === query) {
    score = 0;
  } else if (name.startsWith(query)) {
    score = 1;
  } else if (name.includes(query)) {
    score = 2;
  }

  if (!query.includes("station") && name.includes("station")) {
    score -= 0.5;
  }

  if (!query.includes("road") && name.includes("road")) {
    score += 1;
  }

  if (!query.includes("pier") && name.includes("pier")) {
    score += 1;
  }

  if (modes.includes("tube") || modes.includes("national-rail")) {
    score -= 0.25;
  }

  if (modes.length === 1 && modes[0] === "bus") {
    score += 0.25;
  }

  if (modes.length === 1 && modes[0] === "river-bus" && !query.includes("pier")) {
    score += 2;
  }

  return score;
}

function sortStopMatches(matches, stopName) {
  if (!Array.isArray(matches)) {
    return [];
  }

  return [...matches].sort((left, right) => rankStopMatch(left, stopName) - rankStopMatch(right, stopName));
}

function chooseBestStop(matches, stopName) {
  if (!Array.isArray(matches) || matches.length === 0) {
    return null;
  }

  return sortStopMatches(matches, stopName)[0];
}

async function getArrivals(stopName) {
  if (!stopName || !stopName.trim()) {
    throw new Error("A stop name is required.");
  }

  const searchPayload = await tflFetch(`/StopPoint/Search/${encodeURIComponent(stopName.trim())}`, {
    includeHubs: true,
  });

  const matches = Array.isArray(searchPayload.matches) ? searchPayload.matches : [];
  const bestStop = chooseBestStop(matches, stopName);

  if (!bestStop?.id) {
    return {
      query: stopName,
      stop: null,
      arrivals: [],
      message: "No matching stop found.",
    };
  }

  const rankedMatches = sortStopMatches(matches, stopName).filter((match) => match?.id).slice(0, 5);

  let selectedStop = bestStop;
  let arrivals = [];

  for (const candidate of rankedMatches) {
    try {
      const arrivalsPayload = await tflFetch(`/StopPoint/${encodeURIComponent(candidate.id)}/Arrivals`);
      const candidateArrivals = Array.isArray(arrivalsPayload) ? arrivalsPayload : [];

      if (candidateArrivals.length > 0) {
        selectedStop = candidate;
        arrivals = candidateArrivals;
        break;
      }

      if (arrivals.length === 0) {
        selectedStop = candidate;
        arrivals = candidateArrivals;
      }
    } catch {
      // Try the next nearby match if this stop doesn't expose live predictions.
    }
  }

  return {
    query: stopName,
    stop: {
      id: selectedStop.id ?? null,
      name: selectedStop.name ?? null,
      modes: selectedStop.modes ?? [],
      lat: selectedStop.lat ?? null,
      lon: selectedStop.lon ?? null,
    },
    arrivals: arrivals
      .sort((left, right) => (left.timeToStation ?? Number.MAX_SAFE_INTEGER) - (right.timeToStation ?? Number.MAX_SAFE_INTEGER))
      .map((arrival) => ({
        id: arrival.id ?? null,
        lineId: arrival.lineId ?? null,
        lineName: arrival.lineName ?? null,
        destinationName: arrival.destinationName ?? null,
        platformName: arrival.platformName ?? null,
        stationName: arrival.stationName ?? null,
        towards: arrival.towards ?? null,
        expectedArrival: arrival.expectedArrival ?? null,
        timeToStation: arrival.timeToStation ?? null,
        modeName: arrival.modeName ?? null,
      })),
  };
}

function toRadians(value) {
  return (value * Math.PI) / 180;
}

function haversineDistanceMeters(lat1, lon1, lat2, lon2) {
  const earthRadius = 6371_000;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;

  return 2 * earthRadius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getAdditionalProperty(point, key) {
  const properties = Array.isArray(point?.additionalProperties) ? point.additionalProperties : [];
  return properties.find((property) => property?.key === key)?.value ?? null;
}

async function getBikePoints(lat, lon, radius) {
  const latitude = Number(lat);
  const longitude = Number(lon);
  const maxRadius = Number(radius);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isFinite(maxRadius)) {
    throw new Error("Latitude, longitude, and radius must all be valid numbers.");
  }

  const payload = await tflFetch("/BikePoint");
  const points = Array.isArray(payload) ? payload : [];

  return points
    .map((point) => {
      const distance = haversineDistanceMeters(latitude, longitude, Number(point.lat), Number(point.lon));

      return {
        id: point.id ?? null,
        name: point.commonName ?? null,
        lat: point.lat ?? null,
        lon: point.lon ?? null,
        distanceMeters: Math.round(distance),
        bikesAvailable: getAdditionalProperty(point, "NbBikes"),
        emptyDocks: getAdditionalProperty(point, "NbEmptyDocks"),
        spaces: getAdditionalProperty(point, "NbDocks"),
      };
    })
    .filter((point) => point.distanceMeters <= maxRadius)
    .sort((left, right) => left.distanceMeters - right.distanceMeters);
}

function printUsage() {
  const usage = {
    usage: [
      "node tfl.js status",
      'node tfl.js arrivals "Waterloo"',
      "node tfl.js bikes 51.5074 -0.1278 500",
    ],
  };

  console.log(JSON.stringify(usage, null, 2));
}

async function runCli(argv) {
  const [command, ...args] = argv;

  switch (command) {
    case "status": {
      const result = await getTubeStatus();
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case "arrivals": {
      const stopName = args.join(" ").trim();
      if (!stopName) {
        throw new Error('Usage: node tfl.js arrivals "Waterloo"');
      }

      const result = await getArrivals(stopName);
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case "bikes": {
      if (args.length < 3) {
        throw new Error("Usage: node tfl.js bikes <lat> <lon> <radius>");
      }

      const [lat, lon, radius] = args;
      const result = await getBikePoints(lat, lon, radius);
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    case "help":
    case "--help":
    case "-h":
    case undefined: {
      printUsage();
      return;
    }

    default:
      throw new Error(`Unknown command: ${command}`);
  }
}

if (require.main === module) {
  runCli(process.argv.slice(2)).catch((error) => {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error(JSON.stringify({ error: message }, null, 2));
    process.exitCode = 1;
  });
}

module.exports = {
  getTubeStatus,
  getArrivals,
  getBikePoints,
};
