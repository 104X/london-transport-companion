"use client";

import { useState } from "react";

import { JourneyPlanner } from "@/components/journey-planner";
import { JourneyResults } from "@/components/journey-results";
import { SectionHeading } from "@/components/section-heading";
import { useJourneyPlanner } from "@/hooks/use-journey-planner";
import { useSavedPlaces } from "@/hooks/use-saved-places";
import type { PlannerQuery } from "@/types/app";

export default function HomePage() {
  const [query, setQuery] = useState<PlannerQuery | undefined>();
  const saved = useSavedPlaces();
  const journey = useJourneyPlanner(query);

  return (
    <div className="space-y-6">
      <JourneyPlanner
        savedPlaces={saved.savedPlaces}
        recentJourneys={saved.recentJourneys}
        onAddSavedPlace={saved.addSavedPlace}
        onAddRecentJourney={saved.addRecentJourney}
        onRemoveSavedPlace={saved.removeSavedPlace}
        onSubmit={setQuery}
      />

      <section className="space-y-4">
        <SectionHeading
          title="Journey options"
          description="Compare durations, disruptions, and interchange details. Expand any option for a full leg-by-leg breakdown and route map."
        />
        <JourneyResults
          results={journey.data}
          isLoading={journey.isLoading}
          isError={journey.isError}
          errorMessage={journey.error instanceof Error ? journey.error.message : undefined}
          onRetry={() => journey.refetch()}
          onSavePlace={saved.addSavedPlace}
        />
      </section>
    </div>
  );
}
