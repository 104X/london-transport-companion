"use client";

import { SectionHeading } from "@/components/section-heading";
import { StatusBoard } from "@/components/status-board";
import { useLineStatus } from "@/hooks/use-line-status";

export default function StatusPage() {
  const status = useLineStatus();

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Network Status"
        description="Keep an eye on tube, bus, DLR, Overground, Elizabeth line, tram, and river conditions before you travel."
      />
      <StatusBoard
        statuses={status.data}
        isLoading={status.isLoading}
        isError={status.isError}
        errorMessage={status.error instanceof Error ? status.error.message : undefined}
        onRetry={() => status.refetch()}
      />
    </div>
  );
}
