"use client";

import { MapPinned, TrainFront, Waves } from "lucide-react";

import { ErrorState } from "@/components/error-state";
import { BoardSkeleton } from "@/components/loading-skeletons";
import { SourceBanner } from "@/components/source-banner";
import { TransportChip } from "@/components/transport-chip";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { findSpecificLine, getTransportColor, getTransportSurfaceStyle } from "@/lib/tfl/colors";
import { formatArrivalCountdown, formatDistanceMeters, formatModes } from "@/lib/utils/format";
import type { ApiEnvelope, MatchedArea, StopDiscoveryNode, StopDiscoveryResult, StopPlace } from "@/types/app";

function groupNodes(nodes: StopDiscoveryNode[]) {
  return nodes.reduce<Record<string, StopDiscoveryNode[]>>((groups, node) => {
    groups[node.groupLabel] = [...(groups[node.groupLabel] ?? []), node];
    return groups;
  }, {});
}

function iconForGroup(label: string) {
  if (label === "Ferry") {
    return Waves;
  }

  if (label === "Bus") {
    return MapPinned;
  }

  return TrainFront;
}

function statusTone(status: StopDiscoveryNode["lineStatuses"][number]["statusClass"]) {
  return status === "good" ? "good" : status === "warning" ? "warning" : status === "danger" ? "danger" : "info";
}

function MatchShortlist({
  matches,
  selectedStopId,
  onSelect,
}: {
  matches: MatchedArea[];
  selectedStopId?: string;
  onSelect: (place: StopPlace) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {matches.slice(0, 5).map((match) => {
          const lineName = findSpecificLine(match.lines) ?? match.lines[0];
          const surface = getTransportSurfaceStyle(match.modes[0], lineName, {
            selected: selectedStopId === match.id,
          });

          return (
            <button
              key={match.id}
              type="button"
              className="rounded-full border px-3 py-2 text-xs transition hover:text-foreground"
              style={{
                borderColor: surface.borderColor,
                backgroundColor: selectedStopId === match.id ? surface.accentColor : surface.backgroundColor,
                color: selectedStopId === match.id ? surface.textColor : surface.softTextColor,
              }}
              onClick={() => onSelect(match)}
            >
              {match.name}
            </button>
          );
        })}
    </div>
  );
}

export function StopAreaResults({
  query,
  discovery,
  isLoading,
  isError,
  errorMessage,
  selectedStopId,
  onSelectStop,
}: {
  query: string;
  discovery?: ApiEnvelope<StopDiscoveryResult>;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  selectedStopId?: string;
  onSelectStop: (place: StopPlace) => void;
}) {
  if (isLoading) {
    return <BoardSkeleton />;
  }

  if (isError) {
    return (
      <ErrorState
        title="Area search is unavailable"
        body={errorMessage ?? "TfL is taking longer than expected. Please try the search again shortly."}
      />
    );
  }

  if (!query.trim()) {
    return (
      <EmptyState
        title="Search an area or station"
        body="Type a broad place like Canary Wharf or Stratford and we’ll surface the nearby stations, stops, and live boards."
      />
    );
  }

  if (!discovery || discovery.data.nodes.length === 0) {
    return (
      <EmptyState
        title="No nearby transport nodes found"
        body="Try a nearby landmark, district, postcode, or select one of the autocomplete suggestions."
      />
    );
  }

  const grouped = groupNodes(discovery.data.nodes);

  return (
    <div className="space-y-4">
      <SourceBanner source={discovery.source} message={discovery.message} />

      <Card className="space-y-3 border-border/70 bg-background/70">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">Matched area</p>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            {discovery.data.resolvedPlace?.name ?? query}
          </h2>
          <p className="text-sm text-muted-foreground">
            {discovery.data.ambiguous
              ? "We found several likely matches and plotted the strongest nearby transport nodes."
              : "Showing nearby transport nodes around the best-matched place."}
          </p>
        </div>

        {discovery.data.matchedAreas.length > 1 ? (
          <MatchShortlist matches={discovery.data.matchedAreas} selectedStopId={selectedStopId} onSelect={onSelectStop} />
        ) : null}
      </Card>

      <div className="space-y-4">
        {Object.entries(grouped).map(([groupLabel, nodes]) => {
          const GroupIcon = iconForGroup(groupLabel);
          const groupColor =
            groupLabel === "Bus"
              ? getTransportColor("bus")
              : groupLabel === "Ferry"
                ? getTransportColor("river-bus")
                : groupLabel === "Elizabeth line / rail"
                  ? getTransportColor("elizabeth-line")
                  : getTransportColor("tube");

          return (
            <section key={groupLabel} className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <GroupIcon className="h-4 w-4" style={{ color: groupColor }} />
                {groupLabel}
              </div>

              <div className="space-y-3">
                {nodes.map((node) => {
                    const lineName = findSpecificLine(node.lines) ?? node.lineStatuses[0]?.lineName ?? node.lines[0];
                    const surface = getTransportSurfaceStyle(node.modes[0], lineName, {
                      selected: selectedStopId === node.id,
                    });

                    return (
                      <button
                        key={node.id}
                        type="button"
                        className="w-full rounded-[24px] border px-4 py-4 text-left transition hover:bg-accent-soft/35"
                        style={{
                          borderColor: surface.borderColor,
                          backgroundColor: selectedStopId === node.id ? surface.backgroundColor : undefined,
                          boxShadow: `inset 4px 0 0 0 ${surface.accentColor}`,
                        }}
                        onClick={() => onSelectStop(node)}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <TransportChip label={lineName ?? formatModes(node.modes.slice(0, 1))} mode={node.modes[0]} lineName={lineName} variant="soft" className="mb-2" />
                            <p className="font-medium text-foreground">{node.name}</p>
                            <p className="text-sm text-muted-foreground">{formatModes(node.modes)}</p>
                          </div>
                          <div className="text-right text-xs text-muted-foreground">
                            {node.indicator ? <p>{node.indicator}</p> : null}
                            {typeof node.distanceFromSearch === "number" ? <p>{formatDistanceMeters(node.distanceFromSearch)} away</p> : null}
                          </div>
                        </div>

                        {node.lineStatuses.length > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {node.lineStatuses.slice(0, 3).map((status) => (
                              <div key={status.id} className="flex flex-wrap items-center gap-2">
                                <TransportChip label={status.lineName} mode={status.modeName} lineName={status.lineName ?? status.lineId} variant="soft" />
                                <Badge tone={statusTone(status.statusClass)}>{status.severity}</Badge>
                              </div>
                            ))}
                          </div>
                        ) : null}

                        <div className="mt-3 space-y-2">
                          {node.liveArrivals.length > 0 ? (
                            node.liveArrivals.slice(0, 2).map((arrival, index) => (
                              <div
                                key={[
                                  arrival.id,
                                  arrival.lineId,
                                  arrival.destinationName,
                                  arrival.platformName ?? "",
                                  arrival.expectedArrival,
                                  index,
                                ].join("-")}
                                className="flex items-center justify-between rounded-2xl bg-background/70 px-3 py-2 text-sm"
                                style={{
                                  borderLeft: `4px solid ${getTransportColor(arrival.modeName, arrival.lineName ?? arrival.lineId)}`,
                                }}
                              >
                                <div>
                                  <p className="font-medium text-foreground">
                                    {arrival.lineName} to {arrival.destinationName}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {arrival.platformName ?? arrival.stationName ?? "Live prediction"}
                                  </p>
                                </div>
                                <span className="text-sm font-semibold text-foreground">{formatArrivalCountdown(arrival)}</span>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs text-muted-foreground">No live arrivals right now for this node.</p>
                          )}
                        </div>
                      </button>
                    );
                  })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
