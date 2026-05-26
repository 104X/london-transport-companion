"use client";

import { AlertTriangle, BusFront, ChevronDown, Search, ShipWheel, TrainFront } from "lucide-react";
import { useMemo, useState } from "react";

import { ErrorState } from "@/components/error-state";
import { BoardSkeleton } from "@/components/loading-skeletons";
import { SourceBanner } from "@/components/source-banner";
import { TransportChip } from "@/components/transport-chip";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { getTransportSurfaceStyle } from "@/lib/tfl/colors";
import { buildStatusSections, filterStatusEntries } from "@/lib/tfl/status";
import type { ApiEnvelope, LineStatusEntry } from "@/types/app";
import { Input } from "@/components/ui/input";

export function StatusBoard({
  statuses,
  isLoading,
  isError,
  errorMessage,
  onRetry,
}: {
  statuses?: ApiEnvelope<LineStatusEntry[]>;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
}) {
  if (isLoading) {
    return <BoardSkeleton />;
  }

  if (isError) {
    return (
      <ErrorState
        title="Status feed unavailable"
        body={errorMessage ?? "The network status feed may be slow right now. Please try again shortly."}
        onRetry={onRetry}
      />
    );
  }

  if (!statuses || statuses.data.length === 0) {
    return <EmptyState title="No status information yet" body="Refresh to load the latest mode and line conditions." />;
  }

  const [search, setSearch] = useState("");
  const filtered = useMemo(() => filterStatusEntries(statuses.data, search), [search, statuses.data]);
  const sections = useMemo(() => buildStatusSections(filtered), [filtered]);
  const severeCount = statuses.data.filter((entry) => entry.statusClass === "danger").length;
  const delayedCount = statuses.data.filter((entry) => entry.statusClass === "warning" || entry.statusClass === "info").length;
  const goodCount = statuses.data.filter((entry) => entry.statusClass === "good").length;

  return (
    <div className="space-y-4">
      <SourceBanner source={statuses.source} message={statuses.message} />
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search a line, mode, or disruption"
            aria-label="Search network status"
            className="h-11 pl-11"
          />
        </label>
        <SummaryChip tone={severeCount > 0 ? "danger" : "good"} label={`${severeCount} severe`} />
        <SummaryChip tone={delayedCount > 0 ? "warning" : "good"} label={`${delayedCount} delayed`} />
        <SummaryChip tone="good" label={`${goodCount} good`} />
      </div>

      {severeCount > 0 ? (
        <Card className="rounded-[24px] border-warning/20 bg-warning/5 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-medium text-warning">
            <AlertTriangle className="h-4 w-4" />
            {severeCount} severe network issue{severeCount > 1 ? "s" : ""} reported.
          </div>
        </Card>
      ) : null}

      {sections.length === 0 ? (
        <EmptyState title="No matching lines found" body="Try a line name, mode, or disruption keyword to narrow the board." />
      ) : (
        <div className="space-y-5">
          {sections.map((section) => (
            <section key={section.id} className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <SectionIcon id={section.id} />
                  <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">{section.label}</h2>
                </div>
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{section.entries.length} lines</p>
              </div>
              <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                {section.entries.map((entry) => (
                  <StatusRow key={entry.id} entry={entry} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusRow({ entry }: { entry: LineStatusEntry }) {
  const [expanded, setExpanded] = useState(entry.statusClass === "danger" || entry.statusClass === "warning");
  const surface = getTransportSurfaceStyle(entry.modeName, entry.lineName ?? entry.lineId);

  return (
    <Card
      className="space-y-2 rounded-[24px] px-4 py-3"
      style={{
        borderColor: surface.borderColor,
        boxShadow: `inset 4px 0 0 0 ${surface.accentColor}`,
      }}
    >
      <button type="button" className="flex w-full items-center justify-between gap-3 text-left" onClick={() => setExpanded((value) => !value)}>
        <div className="min-w-0">
          <TransportChip label={entry.lineName} mode={entry.modeName} lineName={entry.lineName ?? entry.lineId} variant="soft" className="mb-1.5" />
          <p className="truncate font-display text-lg font-semibold tracking-tight text-foreground">{entry.lineName}</p>
          <p className="text-xs text-muted-foreground">{entry.modeName.replace(/-/g, " ")}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Badge tone={entry.statusClass}>{entry.severity}</Badge>
          <ChevronDown className={`h-4 w-4 text-muted-foreground transition ${expanded ? "rotate-180" : ""}`} />
        </div>
      </button>

      {expanded ? (
        <div className="space-y-1.5 text-sm text-muted-foreground">
          {entry.details.map((detail, index) => (
            <p key={`${entry.id}-${index}`}>{detail}</p>
          ))}
        </div>
      ) : null}
    </Card>
  );
}

function SummaryChip({
  label,
  tone,
}: {
  label: string;
  tone: "good" | "warning" | "danger";
}) {
  return (
    <Card className="flex h-11 items-center justify-center rounded-2xl px-3 py-2">
      <Badge tone={tone}>{label}</Badge>
    </Card>
  );
}

function SectionIcon({ id }: { id: string }) {
  if (id === "underground-rail") {
    return <TrainFront className="h-4 w-4 text-accent" />;
  }

  if (id === "bus") {
    return <BusFront className="h-4 w-4 text-accent" />;
  }

  return <ShipWheel className="h-4 w-4 text-accent" />;
}
