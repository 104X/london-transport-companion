"use client";

import { Clock3, Star, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { PLANNER_MODE_CATEGORIES, restorePlannerSelectionFromApiModes } from "@/lib/tfl/constants";
import { formatModes } from "@/lib/utils/format";
import type { RecentJourney, SavedPlace, StopPlace } from "@/types/app";

function formatJourneyModeCategories(modes?: string[]) {
  const restored = restorePlannerSelectionFromApiModes(modes);
  if (restored.categories.length === 0) {
    return "All available modes";
  }

  return restored.categories
    .map((value) => PLANNER_MODE_CATEGORIES.find((option) => option.uiValue === value)?.label ?? value)
    .join(", ");
}

export function SavedPlacesPanel({
  savedPlaces,
  recentJourneys,
  onSelect,
  onSelectJourney,
  onRemove,
}: {
  savedPlaces: SavedPlace[];
  recentJourneys: RecentJourney[];
  onSelect?: (place: StopPlace) => void;
  onSelectJourney?: (journey: RecentJourney) => void;
  onRemove?: (id: string) => void;
}) {
  if (savedPlaces.length === 0 && recentJourneys.length === 0) {
    return (
      <EmptyState
        title="No session shortcuts yet"
        body="Save favourite places and plan a trip to build a short list of recent journeys for this session."
      />
    );
  }

  return (
    <div className="space-y-4">
      {savedPlaces.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Star className="h-4 w-4 text-accent" />
            Saved places
          </div>
          <div className="space-y-3">
            {savedPlaces.map((place) => (
              <Card key={place.id} className="flex items-center justify-between gap-3">
                <button type="button" className="flex-1 text-left" onClick={() => onSelect?.(place)}>
                  <p className="font-medium text-foreground">{place.name}</p>
                  <p className="text-sm text-muted-foreground">{formatModes(place.modes)}</p>
                </button>
                {onRemove ? (
                  <Button variant="ghost" size="icon" aria-label={`Remove ${place.name}`} onClick={() => onRemove(place.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                ) : null}
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {recentJourneys.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Clock3 className="h-4 w-4 text-accent" />
            Recent journeys
          </div>
          <div className="space-y-3">
            {recentJourneys.map((journey) => (
              <Card
                key={journey.id}
                className={onSelectJourney ? "cursor-pointer" : undefined}
                onClick={() => onSelectJourney?.(journey)}
              >
                <p className="font-medium text-foreground">
                  {journey.fromLabel} to {journey.toLabel}
                </p>
                <p className="text-sm text-muted-foreground">
                  {formatJourneyModeCategories(journey.query.modes)}
                </p>
              </Card>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
