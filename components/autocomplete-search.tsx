"use client";

import { Search } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";

import { TransportChip } from "@/components/transport-chip";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { findSpecificLine, getTransportSurfaceStyle } from "@/lib/tfl/colors";
import { useStopSearch } from "@/hooks/use-stop-search";
import { formatModes } from "@/lib/utils/format";
import type { StopPlace } from "@/types/app";

export function AutocompleteSearch({
  label,
  placeholder,
  value,
  modes,
  onValueChange,
  onSelect,
}: {
  label: string;
  placeholder: string;
  value: string;
  modes?: string[];
  onValueChange: (value: string) => void;
  onSelect: (place: StopPlace) => void;
}) {
  const [debouncedQuery, setDebouncedQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const listId = useId();

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedQuery(value), 200);
    return () => clearTimeout(timeout);
  }, [value]);

  const search = useStopSearch(debouncedQuery, modes);
  const suggestions = useMemo(() => search.data?.data ?? [], [search.data?.data]);

  return (
    <div className="relative space-y-2">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={value}
          placeholder={placeholder}
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={open}
          role="combobox"
          className="pl-11"
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onChange={(event) => onValueChange(event.target.value)}
        />
      </div>

      {open && value.trim().length > 1 && suggestions.length > 0 ? (
        <Card className="absolute z-20 mt-1 w-full rounded-3xl border-border/80 p-2 shadow-shell">
          <ul id={listId} role="listbox" className="max-h-80 space-y-1 overflow-y-auto">
            {suggestions.map((suggestion) => (
              <li key={suggestion.id}>
                <button
                  type="button"
                  role="option"
                  className="flex w-full items-start justify-between rounded-2xl px-3 py-3 text-left transition hover:bg-accent-soft/35"
                  style={{
                    borderLeft: `4px solid ${getTransportSurfaceStyle(
                      suggestion.modes[0],
                      findSpecificLine(suggestion.lines) ?? suggestion.lines[0],
                    ).accentColor}`,
                  }}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onSelect(suggestion);
                    setOpen(false);
                  }}
                >
                  <span>
                    <TransportChip
                      label={findSpecificLine(suggestion.lines) ?? formatModes(suggestion.modes.slice(0, 1))}
                      mode={suggestion.modes[0]}
                      lineName={findSpecificLine(suggestion.lines) ?? suggestion.lines[0]}
                      variant="soft"
                      className="mb-2"
                    />
                    <span className="block text-sm font-medium text-foreground">{suggestion.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {formatModes(suggestion.modes)}
                      {suggestion.zone ? ` • Zone ${suggestion.zone}` : ""}
                    </span>
                  </span>
                  {suggestion.indicator ? (
                    <span className="rounded-full bg-accent-soft/50 px-2 py-1 text-xs text-muted-foreground">
                      {suggestion.indicator}
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
