"use client";

import { SectionHeading } from "@/components/section-heading";
import { StopFinder } from "@/components/stop-finder";
import { useSavedPlaces } from "@/hooks/use-saved-places";

export function StopsPageClient({
  initialStop,
}: {
  initialStop?: { id?: string; name?: string };
}) {
  const saved = useSavedPlaces();

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Stop Finder"
        description="Search stops and stations, jump to nearby boards from your current location, and inspect live countdowns."
      />
      <StopFinder
        initialStop={initialStop}
        onSavePlace={saved.addSavedPlace}
        onAddRecentPlace={saved.addRecentPlace}
      />
    </div>
  );
}
