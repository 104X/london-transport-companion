"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, MapPinned, Sparkles, Star } from "lucide-react";
import { useState } from "react";

import type { MapLegendItem } from "@/components/map-legend";
import { ErrorState } from "@/components/error-state";
import { JourneySkeleton } from "@/components/loading-skeletons";
import { TransitMap } from "@/components/maps/transit-map";
import { SourceBanner } from "@/components/source-banner";
import { TransportChip } from "@/components/transport-chip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { getLineStyle, getTransportSurfaceStyle } from "@/lib/tfl/colors";
import { formatClock, formatMinutes } from "@/lib/utils/format";
import type { ApiEnvelope, JourneyResult, StopPlace } from "@/types/app";

export function JourneyResults({
  results,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onSavePlace,
}: {
  results?: ApiEnvelope<JourneyResult[]>;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
  onSavePlace: (place: StopPlace) => void;
}) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        <JourneySkeleton />
        <JourneySkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Journey planning is taking longer than expected"
        body={errorMessage ?? "The TfL service may be slow right now. Please try again in a moment."}
        onRetry={onRetry}
      />
    );
  }

  if (!results) {
    return (
      <EmptyState
        title="Plan a trip to see options"
        body="Enter an origin and destination to compare journeys across London transport modes."
      />
    );
  }

  if (results.data.length === 0) {
    return (
      <div className="space-y-4">
        <SourceBanner source={results.source} message={results.message} />
        <EmptyState
          title="No journey options found"
          body="Try a nearby stop, a postcode, or broadening the travel modes to get more route options."
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SourceBanner source={results.source} message={results.message} />
      <AnimatePresence initial={false}>
        {results.data.map((journey, index) => (
          <JourneyCard key={journey.id} journey={journey} priority={index === 0} onSavePlace={onSavePlace} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function getLegLabel(leg: JourneyResult["legs"][number]) {
  if (leg.isWalking) {
    return "Walk";
  }

  if (leg.lineName) {
    return /line$/i.test(leg.lineName) ? leg.lineName : `${leg.lineName} line`;
  }

  return leg.mode;
}

function JourneyCard({
  journey,
  priority,
  onSavePlace,
}: {
  journey: JourneyResult;
  priority: boolean;
  onSavePlace: (place: StopPlace) => void;
}) {
  const [expanded, setExpanded] = useState(priority);
  const firstLeg = journey.legs[0];
  const lastLeg = journey.legs[journey.legs.length - 1];
  const mapPolylines = journey.legs
    .filter((leg) => leg.path.length > 1)
    .map((leg, index) => ({
      id: `${journey.id}-leg-${index + 1}`,
      points: leg.path,
      mode: leg.mode,
      lineName: leg.lineName ?? leg.lineId,
    }));
  const legendItems = journey.legs.reduce<MapLegendItem[]>((items, leg, index) => {
    const id = `${leg.mode}-${leg.lineName ?? leg.lineId ?? index}`;
    if (items.some((item) => item.id === id)) {
      return items;
    }

    return [
      ...items,
      {
        id,
        label: leg.isWalking ? "Walk" : leg.lineName ?? leg.mode,
        color: getLineStyle(leg.mode, leg.lineName ?? leg.lineId).color,
        dashArray: leg.isWalking || leg.mode === "cycle" ? "yes" : undefined,
      },
    ];
  }, []);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
    >
      <Card className="space-y-4 rounded-[30px] p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge tone={priority ? "good" : "neutral"}>{priority ? "Recommended" : "Alternative"}</Badge>
              {journey.disruptions.length > 0 ? <Badge tone="warning">Disruption reported</Badge> : null}
            </div>
            <h3 className="font-display text-2xl font-semibold tracking-tight text-foreground">{formatMinutes(journey.durationMinutes)}</h3>
            <p className="text-sm text-muted-foreground">
              {formatClock(journey.departureTime)} to {formatClock(journey.arrivalTime)} • {journey.interchangeCount} changes
            </p>
          </div>

          <div className="text-right text-sm text-muted-foreground">
            {journey.fareText ? <p>{journey.fareText}</p> : null}
            <p>{journey.legs.filter((leg) => !leg.isWalking).length} transit legs</p>
          </div>
        </div>

          <div className="flex flex-wrap gap-2">
          {journey.legs.map((leg) => (
            <TransportChip key={leg.id} label={getLegLabel(leg)} mode={leg.mode} lineName={leg.lineName ?? leg.lineId} />
          ))}
        </div>

        {journey.disruptions.length > 0 ? (
          <div className="rounded-2xl bg-warning/10 px-4 py-3 text-sm text-warning">
            <p className="font-medium">Heads up</p>
            <p>{journey.disruptions[0]}</p>
          </div>
        ) : (
          <div className="rounded-2xl bg-success/10 px-4 py-3 text-sm text-success">
            <p className="font-medium">Smooth trip</p>
            <p>No disruption messages were attached to this option.</p>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setExpanded((value) => !value)}>
            <ChevronDown className={`h-4 w-4 transition ${expanded ? "rotate-180" : ""}`} />
            {expanded ? "Hide details" : "Show details"}
          </Button>
          {firstLeg ? (
            <Button variant="ghost" onClick={() => onSavePlace(firstLeg.departurePoint)}>
              <Star className="h-4 w-4" />
              Save origin
            </Button>
          ) : null}
          {lastLeg ? (
            <Button variant="ghost" onClick={() => onSavePlace(lastLeg.arrivalPoint)}>
              <MapPinned className="h-4 w-4" />
              Save destination
            </Button>
          ) : null}
        </div>

        <AnimatePresence initial={false}>
          {expanded ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-4 overflow-hidden"
            >
              <TransitMap
                markers={[
                  ...(firstLeg
                    ? [
                        {
                          id: `${journey.id}-origin`,
                          label: firstLeg.departurePoint.name,
                          position: firstLeg.departurePoint.coordinates,
                          mode: firstLeg.mode,
                          lineName: firstLeg.lineName ?? firstLeg.lineId,
                          selected: true,
                        },
                      ]
                    : []),
                  ...(lastLeg
                    ? [
                        {
                          id: `${journey.id}-destination`,
                          label: lastLeg.arrivalPoint.name,
                          position: lastLeg.arrivalPoint.coordinates,
                          mode: lastLeg.mode,
                          lineName: lastLeg.lineName ?? lastLeg.lineId,
                        },
                      ]
                    : []),
                ]}
                polylines={mapPolylines}
                legendItems={legendItems}
                height={280}
              />

              <div className="space-y-3">
                {journey.legs.map((leg, index) => (
                  <div
                    key={leg.id}
                    className="rounded-[24px] border bg-background/55 p-4"
                    style={{
                      borderColor: getTransportSurfaceStyle(leg.mode, leg.lineName ?? leg.lineId).borderColor,
                      backgroundColor: getTransportSurfaceStyle(leg.mode, leg.lineName ?? leg.lineId, {
                        selected: index === 0,
                      }).backgroundColor,
                      boxShadow: `inset 4px 0 0 0 ${getTransportSurfaceStyle(leg.mode, leg.lineName ?? leg.lineId).accentColor}`,
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <TransportChip
                          label={leg.isWalking ? "Walking" : getLegLabel(leg)}
                          mode={leg.mode}
                          lineName={leg.lineName ?? leg.lineId}
                        />
                        {index === 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Sparkles className="h-3.5 w-3.5 text-accent" />
                            Start here
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatClock(leg.departureTime)} to {formatClock(leg.arrivalTime)}
                      </p>
                    </div>
                    <p className="font-medium text-foreground">{leg.instruction}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {leg.departurePoint.name} to {leg.arrivalPoint.name} • {formatMinutes(leg.durationMinutes)}
                    </p>
                    {leg.disruptions.length > 0 ? (
                      <p className="mt-2 text-sm text-warning">{leg.disruptions[0]}</p>
                    ) : null}
                    {leg.accessibilityWarnings.length > 0 ? (
                      <p className="mt-2 text-sm text-muted-foreground">{leg.accessibilityWarnings[0]}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
}
