"use client";

import { ArrowRightLeft, BusFront, Clock3, LocateFixed, ShipWheel, Star, TrainFront, Bike } from "lucide-react";
import { startTransition, useState } from "react";

import { AutocompleteSearch } from "@/components/autocomplete-search";
import { SavedPlacesPanel } from "@/components/saved-places-panel";
import { TransportChip } from "@/components/transport-chip";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  ACCESSIBILITY_OPTIONS,
  PLANNER_MODE_CATEGORIES,
  PLANNER_RAIL_MODE_OPTIONS,
  mapPlannerSelectionToApiModes,
  restorePlannerSelectionFromApiModes,
  type PlannerModeCategory,
  type PlannerRailMode,
} from "@/lib/tfl/constants";
import { getTransportSurfaceStyle } from "@/lib/tfl/colors";
import { cn } from "@/lib/utils/cn";
import { coordinatesAreValid } from "@/lib/utils/format";
import type { PlannerQuery, RecentJourney, SavedPlace, StopPlace } from "@/types/app";

interface JourneyPlannerProps {
  savedPlaces: SavedPlace[];
  recentJourneys: RecentJourney[];
  onAddSavedPlace: (place: StopPlace) => void;
  onAddRecentJourney: (query: PlannerQuery, fromPlace?: StopPlace, toPlace?: StopPlace) => void;
  onRemoveSavedPlace: (id: string) => void;
  onSubmit: (query: PlannerQuery) => void;
}

type TimeSetting = "leave-now" | "depart-at" | "arrive-by";

const categoryIcons = {
  "underground-rail": TrainFront,
  bus: BusFront,
  ferry: ShipWheel,
  cycling: Bike,
} as const;

export function JourneyPlanner({
  savedPlaces,
  recentJourneys,
  onAddSavedPlace,
  onAddRecentJourney,
  onRemoveSavedPlace,
  onSubmit,
}: JourneyPlannerProps) {
  const [fromInput, setFromInput] = useState("Victoria");
  const [toInput, setToInput] = useState("Waterloo");
  const [fromPlace, setFromPlace] = useState<StopPlace | undefined>();
  const [toPlace, setToPlace] = useState<StopPlace | undefined>();
  const [timeSetting, setTimeSetting] = useState<TimeSetting>("leave-now");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [modeCategories, setModeCategories] = useState<PlannerModeCategory[]>(["underground-rail", "bus"]);
  const [railModes, setRailModes] = useState<PlannerRailMode[]>(PLANNER_RAIL_MODE_OPTIONS.map((option) => option.uiValue));
  const [accessibilityPreferences, setAccessibilityPreferences] = useState<string[]>([]);

  function toggleModeCategory(mode: PlannerModeCategory) {
    setModeCategories((current) => {
      const exists = current.includes(mode);

      if (exists) {
        return current.filter((value) => value !== mode);
      }

      return [...current, mode];
    });

    if (mode === "underground-rail") {
      setRailModes((current) =>
        current.length > 0 ? current : PLANNER_RAIL_MODE_OPTIONS.map((option) => option.uiValue),
      );
    }
  }

  function toggleRailMode(mode: PlannerRailMode) {
    setRailModes((current) => {
      const next = current.includes(mode) ? current.filter((value) => value !== mode) : [...current, mode];
      setModeCategories((existing) => {
        if (next.length === 0) {
          return existing.filter((value) => value !== "underground-rail");
        }

        return existing.includes("underground-rail") ? existing : [...existing, "underground-rail"];
      });
      return next;
    });
  }

  function toggleAccessibilityPreference(value: string) {
    setAccessibilityPreferences((current) =>
      current.includes(value) ? current.filter((entry) => entry !== value) : [...current, value],
    );
  }

  function swapPlaces() {
    setFromInput(toInput);
    setToInput(fromInput);
    setFromPlace(toPlace);
    setToPlace(fromPlace);
  }

  function resolvePlannerValue(input: string, place?: StopPlace) {
    if (place && place.name === input && coordinatesAreValid(place.coordinates)) {
      return `${place.coordinates.lat},${place.coordinates.lon}`;
    }

    return input;
  }

  function submit() {
    const query: PlannerQuery = {
      from: resolvePlannerValue(fromInput, fromPlace),
      to: resolvePlannerValue(toInput, toPlace),
      fromName: fromInput,
      toName: toInput,
      modes: mapPlannerSelectionToApiModes(modeCategories, railModes),
      accessibilityPreferences,
      timeIs: timeSetting === "arrive-by" ? "Arriving" : "Departing",
      date: timeSetting === "leave-now" ? undefined : date || undefined,
      time: timeSetting === "leave-now" ? undefined : time || undefined,
    };

    onAddRecentJourney(query, fromPlace, toPlace);

    startTransition(() => onSubmit(query));
  }

  const canSaveFrom = Boolean(fromPlace);
  const canSaveTo = Boolean(toPlace);

  return (
    <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
      <Card className="space-y-5 rounded-[32px] p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">Journey planner</p>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">Plan London journeys fast</h1>
          </div>
          <div className="hidden rounded-2xl bg-accent-soft/45 px-3 py-2 text-xs text-muted-foreground sm:flex sm:items-center sm:gap-2">
            <Clock3 className="h-4 w-4 text-accent" />
            Live arrivals, nearby stops, and service status
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
            <div className="space-y-2">
              <AutocompleteSearch
                label="From"
                placeholder="Station, stop, or postcode"
                value={fromInput}
                onValueChange={(value) => {
                  setFromInput(value);
                  if (fromPlace?.name !== value) {
                    setFromPlace(undefined);
                  }
                }}
                onSelect={(place) => {
                  setFromPlace(place);
                  setFromInput(place.name);
                }}
              />
              <div className="flex justify-end">
                <Button variant="ghost" size="sm" disabled={!canSaveFrom} onClick={() => fromPlace && onAddSavedPlace(fromPlace)}>
                  <Star className="h-4 w-4" />
                  Save
                </Button>
              </div>
            </div>

            <Button variant="secondary" size="icon" className="mx-auto" aria-label="Swap origin and destination" onClick={swapPlaces}>
              <ArrowRightLeft className="h-4 w-4" />
            </Button>

            <div className="space-y-2">
              <AutocompleteSearch
                label="To"
                placeholder="Station, stop, or postcode"
                value={toInput}
                onValueChange={(value) => {
                  setToInput(value);
                  if (toPlace?.name !== value) {
                    setToPlace(undefined);
                  }
                }}
                onSelect={(place) => {
                  setToPlace(place);
                  setToInput(place.name);
                }}
              />
              <div className="flex justify-end">
                <Button variant="ghost" size="sm" disabled={!canSaveTo} onClick={() => toPlace && onAddSavedPlace(toPlace)}>
                  <Star className="h-4 w-4" />
                  Save
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {[
                { value: "leave-now", label: "Leave now" },
                { value: "depart-at", label: "Depart at" },
                { value: "arrive-by", label: "Arrive by" },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={cn(
                    "rounded-full px-4 py-2 text-sm transition",
                    timeSetting === option.value
                      ? "bg-accent text-accent-foreground"
                      : "bg-accent-soft/40 text-muted-foreground hover:bg-accent-soft/60",
                  )}
                  onClick={() => setTimeSetting(option.value as TimeSetting)}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {timeSetting !== "leave-now" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-2 text-sm font-medium text-foreground">
                  <span>Date</span>
                  <input
                    type="date"
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                    className="h-12 w-full rounded-2xl border border-border bg-background/70 px-4"
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-foreground">
                  <span>Time</span>
                  <input
                    type="time"
                    value={time}
                    onChange={(event) => setTime(event.target.value)}
                    className="h-12 w-full rounded-2xl border border-border bg-background/70 px-4"
                  />
                </label>
              </div>
            ) : null}
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <LocateFixed className="h-4 w-4 text-accent" />
              Modes
            </div>
            <div className="flex flex-wrap gap-2">
              {PLANNER_MODE_CATEGORIES.map((option) => {
                const selected = modeCategories.includes(option.uiValue);
                const surface = getTransportSurfaceStyle(option.colorMode, option.label, {
                  selected,
                });
                const Icon = categoryIcons[option.uiValue];

                return (
                  <button
                    key={option.uiValue}
                    type="button"
                    className={cn("inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition")}
                    style={{
                      borderColor: surface.borderColor,
                      backgroundColor: selected ? surface.accentColor : surface.backgroundColor,
                      color: selected ? surface.textColor : surface.softTextColor,
                      boxShadow: selected ? `0 0 0 1px ${surface.borderColor}` : undefined,
                    }}
                    onClick={() => toggleModeCategory(option.uiValue)}
                  >
                    <Icon className="h-4 w-4" />
                    {option.label}
                  </button>
                );
              })}
            </div>
            {modeCategories.includes("underground-rail") ? (
              <div className="space-y-2 rounded-[24px] border border-border/70 bg-background/60 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-foreground">Advanced rail filter</p>
                    <p className="text-xs text-muted-foreground">Refine Underground & rail without losing the broad top-level category.</p>
                  </div>
                  <TransportChip label="Underground & rail" mode="tube" lineName="Jubilee" variant="soft" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {PLANNER_RAIL_MODE_OPTIONS.map((option) => {
                    const selected = railModes.includes(option.uiValue);
                    const surface = getTransportSurfaceStyle(option.uiValue, option.label, {
                      selected,
                    });

                    return (
                      <button
                        key={option.uiValue}
                        type="button"
                        className="rounded-full border px-3 py-2 text-sm transition"
                        style={{
                          borderColor: surface.borderColor,
                          backgroundColor: selected ? surface.accentColor : surface.backgroundColor,
                          color: selected ? surface.textColor : surface.softTextColor,
                        }}
                        onClick={() => toggleRailMode(option.uiValue)}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          <div className="space-y-3">
            <div className="text-sm font-medium text-foreground">Accessibility preferences</div>
            <div className="grid gap-2">
              {ACCESSIBILITY_OPTIONS.map((option) => (
                <label key={option.value} className="flex items-center gap-3 rounded-2xl bg-background/55 px-4 py-3 text-sm">
                  <input
                    type="checkbox"
                    checked={accessibilityPreferences.includes(option.value)}
                    onChange={() => toggleAccessibilityPreference(option.value)}
                    className="h-4 w-4 rounded border-border text-accent focus:ring-accent"
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <Button className="w-full" onClick={submit}>
          Plan trip
        </Button>
      </Card>

      <Card className="space-y-4 rounded-[32px] p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">Session shortcuts</p>
          <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">Saved places and recent journeys</h2>
        </div>
        <SavedPlacesPanel
          savedPlaces={savedPlaces}
          recentJourneys={recentJourneys}
          onSelect={(place) => {
            setFromPlace(place);
            setFromInput(place.name);
          }}
          onSelectJourney={(journey) => {
            setFromInput(journey.fromLabel);
            setToInput(journey.toLabel);
            setFromPlace(journey.fromPlace);
            setToPlace(journey.toPlace);
            setTimeSetting(journey.query.timeIs === "Arriving" ? "arrive-by" : journey.query.date || journey.query.time ? "depart-at" : "leave-now");
            setDate(journey.query.date ?? "");
            setTime(journey.query.time ?? "");
            const restoredSelection = restorePlannerSelectionFromApiModes(journey.query.modes);
            if (restoredSelection.categories.length > 0) {
              setModeCategories(restoredSelection.categories);
            }
            if (restoredSelection.railModes.length > 0) {
              setRailModes(restoredSelection.railModes);
            }
            setAccessibilityPreferences(journey.query.accessibilityPreferences ?? []);
            startTransition(() => onSubmit(journey.query));
          }}
          onRemove={onRemoveSavedPlace}
        />
      </Card>
    </div>
  );
}
