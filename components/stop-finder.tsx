"use client";

import { Navigation, Route, Star } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import type { MapLegendItem } from "@/components/map-legend";
import { ArrivalsBoard } from "@/components/arrivals-board";
import { AutocompleteSearch } from "@/components/autocomplete-search";
import { ErrorState } from "@/components/error-state";
import { TransitMap } from "@/components/maps/transit-map";
import { StopAreaResults } from "@/components/stop-area-results";
import { SourceBanner } from "@/components/source-banner";
import { TransportChip } from "@/components/transport-chip";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { useGeolocation } from "@/hooks/use-geolocation";
import { useStopDiscovery } from "@/hooks/use-stop-discovery";
import { useLineSequence, useNearbyStops, useStopArrivals, useStopDetail, useStopRoutes } from "@/hooks/use-stop-data";
import { findSpecificLine, getTransportColor, getTransportSurfaceStyle } from "@/lib/tfl/colors";
import { formatModes } from "@/lib/utils/format";
import type { StopPlace } from "@/types/app";

export function StopFinder({
  onSavePlace,
  onAddRecentPlace,
  initialStop,
}: {
  onSavePlace: (place: StopPlace) => void;
  onAddRecentPlace: (place: StopPlace) => void;
  initialStop?: { id?: string; name?: string };
}) {
  const [searchValue, setSearchValue] = useState("");
  const [selectedStop, setSelectedStop] = useState<StopPlace | undefined>();
  const [selectedRouteKey, setSelectedRouteKey] = useState<string | undefined>();
  const hasAreaQuery = searchValue.trim().length > 1;
  const geolocation = useGeolocation();
  const discovery = useStopDiscovery(searchValue);
  const nearby = useNearbyStops(geolocation.coords?.latitude, geolocation.coords?.longitude);
  const stopDetail = useStopDetail(selectedStop?.id);
  const arrivals = useStopArrivals(selectedStop?.id);
  const routes = useStopRoutes(selectedStop?.id);
  const selectedRoute = routes.data?.data.find(
    (route) => [route.lineId, route.direction ?? "", route.destinationName ?? ""].join("|") === selectedRouteKey,
  );
  const lineSequence = useLineSequence(selectedRoute?.lineId, selectedRoute?.direction?.toLowerCase());

  const discoveredNodes = discovery.data?.data.nodes ?? [];
  const resolvedPlace = discovery.data?.data.resolvedPlace;
  const activeStop = stopDetail.data?.data ?? selectedStop;
  const nearbyStops = nearby.data?.data ?? [];

  function handleStopSelection(place: StopPlace) {
    setSelectedStop(place);
    onAddRecentPlace(place);
  }

  useEffect(() => {
    const stopId = initialStop?.id;
    const name = initialStop?.name;

    if (!stopId || !name) {
      return;
    }

    setSelectedStop((current) =>
      current?.id === stopId
        ? current
        : {
            id: stopId,
            name,
            modes: [],
            lines: [],
            coordinates: { lat: 51.5074, lon: -0.1278 },
          },
    );
    setSearchValue(name);
  }, [initialStop?.id, initialStop?.name]);

  useEffect(() => {
    if (!hasAreaQuery || !discoveredNodes.length) {
      return;
    }

    if (!selectedStop || !discoveredNodes.some((node) => node.id === selectedStop.id)) {
      setSelectedStop(discoveredNodes[0]);
    }
  }, [discoveredNodes, hasAreaQuery, selectedStop]);

  useEffect(() => {
    const firstRoute = routes.data?.data[0];
    if (!firstRoute) {
      setSelectedRouteKey(undefined);
      return;
    }

    const firstKey = [firstRoute.lineId, firstRoute.direction ?? "", firstRoute.destinationName ?? ""].join("|");
    const hasSelected =
      selectedRouteKey &&
      routes.data?.data.some((route) => [route.lineId, route.direction ?? "", route.destinationName ?? ""].join("|") === selectedRouteKey);

    if (!hasSelected) {
      setSelectedRouteKey(firstKey);
    }
  }, [routes.data?.data, selectedRouteKey]);

  const mapMarkers = useMemo(
    () => {
      const sourcePlaces = hasAreaQuery ? discoveredNodes : [activeStop, ...nearbyStops].filter(Boolean);
      const seen = new Set<string>();
      const markers: Array<{
        id: string;
        label: string;
        position: StopPlace["coordinates"];
        mode?: string;
        lineName?: string;
        lineNames?: string[];
        selected?: boolean;
        onClick: () => void;
      }> = sourcePlaces
        .filter((place): place is StopPlace => Boolean(place))
        .filter((place) => {
          if (seen.has(place.id)) {
            return false;
          }

          seen.add(place.id);
          return true;
        })
        .map((place) => ({
          id: place.id,
          label: place.name,
          position: place.coordinates,
          mode: place.modes[0],
          lineName: findSpecificLine(place.lines) ?? place.lines[0],
          lineNames: place.lines,
          selected: place.id === activeStop?.id,
          onClick: () => {
            setSelectedStop(place);
            onAddRecentPlace(place);
          },
        }));

      if (hasAreaQuery && resolvedPlace && !seen.has(resolvedPlace.id)) {
        markers.unshift({
          id: resolvedPlace.id,
          label: `${resolvedPlace.name} area`,
          position: resolvedPlace.coordinates,
          mode: resolvedPlace.modes[0],
          lineName: findSpecificLine(resolvedPlace.lines) ?? resolvedPlace.lines[0],
          lineNames: resolvedPlace.lines,
          onClick: () => setSelectedStop(resolvedPlace),
        });
      }

      return markers;
    },
    [activeStop?.id, discoveredNodes, hasAreaQuery, nearbyStops, onAddRecentPlace, resolvedPlace],
  );
  const stopMapPolylines = useMemo(
    () =>
      lineSequence.data?.data.path?.length && selectedRoute
        ? [
            {
              id: `${selectedRoute.lineId}-${selectedRoute.direction ?? "all"}`,
              points: lineSequence.data.data.path,
              mode: activeStop?.modes[0],
              lineName: selectedRoute.lineName ?? selectedRoute.lineId,
            },
          ]
        : [],
    [activeStop?.modes, lineSequence.data?.data.path, selectedRoute],
  );
  const mapLegendItems = useMemo(() => {
    const sourcePlaces = hasAreaQuery ? discoveredNodes : [activeStop, ...nearbyStops].filter(Boolean);
    const markerItems = sourcePlaces.reduce<MapLegendItem[]>((items, place) => {
      const lineName = findSpecificLine(place?.lines ?? []) ?? place?.lines?.[0];
      const label = lineName ?? formatModes(place?.modes?.slice(0, 1) ?? []);
      const id = `${place?.modes?.[0] ?? "unknown"}-${lineName ?? label}`;

      if (!label || items.some((item) => item.id === id)) {
        return items;
      }

      return [
        ...items,
        {
          id,
          label,
          color: getTransportColor(place?.modes?.[0], lineName),
        },
      ];
    }, []);

    if (selectedRoute) {
      const routeId = `route-${selectedRoute.lineId}-${selectedRoute.direction ?? "all"}`;
      if (!markerItems.some((item) => item.id === routeId)) {
        markerItems.unshift({
          id: routeId,
          label: selectedRoute.lineName,
          color: getTransportColor(activeStop?.modes[0], selectedRoute.lineName ?? selectedRoute.lineId),
        });
      }
    }

    return markerItems;
  }, [activeStop, discoveredNodes, hasAreaQuery, nearbyStops, selectedRoute]);

  return (
    <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
      <div className="space-y-5">
        <Card className="space-y-4 rounded-[32px] p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">Stop finder</p>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">Find stops, stations, and live boards</h1>
          </div>

          <AutocompleteSearch
            label="Search by name or postcode"
            placeholder="Try Waterloo, Bank, SW1A 1AA"
            value={searchValue}
            onValueChange={setSearchValue}
            onSelect={(place) => {
              setSearchValue(place.name);
              handleStopSelection(place);
            }}
          />
          <p className="text-sm text-muted-foreground">
            Broad place names work too. We&apos;ll search the wider area even if you do not pick an exact suggestion.
          </p>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={geolocation.requestLocation}>
              <Navigation className="h-4 w-4" />
              Nearby stops
            </Button>
            {selectedStop ? (
              <Button variant="ghost" onClick={() => onSavePlace(selectedStop)}>
                <Star className="h-4 w-4" />
                Save stop
              </Button>
            ) : null}
          </div>

          {hasAreaQuery ? (
            <StopAreaResults
              query={searchValue}
              discovery={discovery.data}
              isLoading={discovery.isLoading}
              isError={discovery.isError}
              errorMessage={discovery.error instanceof Error ? discovery.error.message : undefined}
              selectedStopId={selectedStop?.id}
              onSelectStop={handleStopSelection}
            />
          ) : geolocation.error ? (
            <ErrorState title="Location unavailable" body={geolocation.error} />
          ) : nearby.data ? (
            <div className="space-y-3">
              <SourceBanner source={nearby.data.source} message={nearby.data.message} />
              {nearbyStops.map((stop) => {
                  const lineName = findSpecificLine(stop.lines) ?? stop.lines[0];
                  const surface = getTransportSurfaceStyle(stop.modes[0], lineName, {
                    selected: selectedStop?.id === stop.id,
                  });

                  return (
                    <button
                      key={stop.id}
                      type="button"
                      className="w-full rounded-[24px] border bg-background/55 px-4 py-4 text-left transition hover:bg-accent-soft/35"
                      style={{
                        borderColor: surface.borderColor,
                        backgroundColor: selectedStop?.id === stop.id ? surface.backgroundColor : undefined,
                        boxShadow: `inset 4px 0 0 0 ${surface.accentColor}`,
                      }}
                      onClick={() => handleStopSelection(stop)}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <TransportChip label={lineName ?? formatModes(stop.modes.slice(0, 1))} mode={stop.modes[0]} lineName={lineName} variant="soft" className="mb-2" />
                          <p className="font-medium text-foreground">{stop.name}</p>
                          <p className="text-sm text-muted-foreground">{formatModes(stop.modes)}</p>
                        </div>
                        {typeof stop.distance === "number" ? (
                          <span className="text-xs text-muted-foreground">{Math.round(stop.distance)}m</span>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
            </div>
          ) : (
            <EmptyState
              title="Search or use your location"
              body="Choose a stop to view route information, nearby interchange options, and live arrivals."
            />
          )}
        </Card>
      </div>

      <div className="space-y-5">
        <Card className="space-y-4 rounded-[32px] p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">
                {hasAreaQuery ? "Focused stop" : "Selected stop"}
              </p>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground">
                {activeStop?.name ?? "Pick a stop to inspect"}
              </h2>
              {activeStop ? <p className="text-sm text-muted-foreground">{formatModes(activeStop.modes)}</p> : null}
            </div>
            {activeStop?.indicator ? <span className="rounded-full bg-accent-soft/50 px-3 py-1 text-xs text-muted-foreground">{activeStop.indicator}</span> : null}
          </div>

          {activeStop ? (
            <>
              <TransitMap markers={mapMarkers} polylines={stopMapPolylines} legendItems={mapLegendItems} height={260} />
              {routes.data?.data.length ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <Route className="h-4 w-4 text-accent" />
                    Routes serving this stop
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {routes.data.data.map((route) => (
                      <button
                        key={[route.lineId, route.lineName, route.direction ?? "", route.destinationName ?? ""].join("-")}
                        type="button"
                        className="rounded-full transition"
                        onClick={() => setSelectedRouteKey([route.lineId, route.direction ?? "", route.destinationName ?? ""].join("|"))}
                      >
                        <TransportChip
                          label={`${route.lineName}${route.destinationName ? ` • ${route.destinationName}` : ""}`}
                          mode={activeStop?.modes[0]}
                          lineName={route.lineName ?? route.lineId}
                          variant={
                            selectedRouteKey === [route.lineId, route.direction ?? "", route.destinationName ?? ""].join("|") ? "filled" : "soft"
                          }
                        />
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState title="No stop selected" body="Nearby results and station searches will appear here once you pick a stop." />
          )}
        </Card>

        <ArrivalsBoard
          arrivals={arrivals.data}
          isLoading={arrivals.isLoading}
          isError={arrivals.isError}
          errorMessage={arrivals.error instanceof Error ? arrivals.error.message : undefined}
          onRefresh={() => arrivals.refetch()}
        />
      </div>
    </div>
  );
}
