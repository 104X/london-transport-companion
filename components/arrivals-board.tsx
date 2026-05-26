"use client";

import { RefreshCcw } from "lucide-react";

import { ErrorState } from "@/components/error-state";
import { BoardSkeleton } from "@/components/loading-skeletons";
import { SourceBanner } from "@/components/source-banner";
import { TransportChip } from "@/components/transport-chip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { getTransportSurfaceStyle } from "@/lib/tfl/colors";
import { formatArrivalCountdown, formatClock } from "@/lib/utils/format";
import type { ApiEnvelope, ArrivalPrediction } from "@/types/app";

function groupArrivals(arrivals: ArrivalPrediction[]) {
  return arrivals.reduce<Record<string, ArrivalPrediction[]>>((groups, arrival) => {
    const key = `${arrival.lineName}-${arrival.destinationName}`;
    groups[key] = [...(groups[key] ?? []), arrival];
    return groups;
  }, {});
}

export function ArrivalsBoard({
  arrivals,
  isLoading,
  isError,
  errorMessage,
  onRefresh,
}: {
  arrivals?: ApiEnvelope<ArrivalPrediction[]>;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRefresh: () => void;
}) {
  if (isLoading) {
    return <BoardSkeleton />;
  }

  if (isError) {
    return (
      <ErrorState
        title="Live arrivals are unavailable"
        body={errorMessage ?? "TfL predictions are not responding right now. Please try again shortly."}
        onRetry={onRefresh}
      />
    );
  }

  if (!arrivals || arrivals.data.length === 0) {
    return (
      <EmptyState
        title="No live arrivals yet"
        body="Select a stop to see countdowns, grouped by route and destination."
      />
    );
  }

  const grouped = groupArrivals(arrivals.data);

  return (
    <div className="space-y-4">
      <SourceBanner source={arrivals.source} message={arrivals.message} />
      <div className="flex justify-end">
        <Button variant="secondary" size="sm" onClick={onRefresh}>
          <RefreshCcw className="h-4 w-4" />
          Refresh
        </Button>
      </div>
      <div className="space-y-3">
        {Object.entries(grouped).map(([key, items]) => {
          const primary = items[0];
          const surface = getTransportSurfaceStyle(primary?.modeName, primary?.lineName ?? primary?.lineId);

          return (
            <Card
              key={key}
              className="space-y-3"
              style={{
                borderColor: surface.borderColor,
                boxShadow: `inset 4px 0 0 0 ${surface.accentColor}`,
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  {primary ? <TransportChip label={primary.lineName} mode={primary.modeName} lineName={primary.lineName ?? primary.lineId} className="mb-2" /> : null}
                  <p className="font-display text-xl font-semibold tracking-tight text-foreground">{primary?.lineName}</p>
                  <p className="text-sm text-muted-foreground">{primary?.destinationName}</p>
                </div>
                {primary?.platformName ? <Badge tone="info">{primary.platformName}</Badge> : null}
              </div>
              <div className="space-y-2">
                {items.slice(0, 3).map((item, index) => (
                  <div
                    key={[item.id, item.expectedArrival, item.lineId, index].join("-")}
                    className="flex items-center justify-between rounded-2xl bg-background/55 px-4 py-3"
                    style={{
                      borderLeft: `4px solid ${getTransportSurfaceStyle(item.modeName, item.lineName ?? item.lineId).accentColor}`,
                    }}
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{formatArrivalCountdown(item)}</p>
                      <p className="text-xs text-muted-foreground">{formatClock(item.expectedArrival)}</p>
                    </div>
                    <div className="text-right text-xs text-muted-foreground">
                      {item.towards ? <p>{item.towards}</p> : null}
                      {item.platformName ? <p>{item.platformName}</p> : null}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
