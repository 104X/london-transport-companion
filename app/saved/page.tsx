"use client";

import { useRouter } from "next/navigation";

import { SavedPlacesPanel } from "@/components/saved-places-panel";
import { SectionHeading } from "@/components/section-heading";
import { Card } from "@/components/ui/card";
import { useSavedPlaces } from "@/hooks/use-saved-places";

export default function SavedPage() {
  const router = useRouter();
  const saved = useSavedPlaces();

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Saved Places"
        description="Session-only shortcuts stay on this device until the browser session ends. Nothing is stored on a server in v1."
      />
      <Card className="rounded-[32px] p-5">
        <SavedPlacesPanel
          savedPlaces={saved.savedPlaces}
          recentJourneys={saved.recentJourneys}
          onSelect={(place) => router.push(`/stops?stopId=${encodeURIComponent(place.id)}&name=${encodeURIComponent(place.name)}`)}
          onSelectJourney={(journey) => router.push("/")}
          onRemove={saved.removeSavedPlace}
        />
      </Card>
    </div>
  );
}
