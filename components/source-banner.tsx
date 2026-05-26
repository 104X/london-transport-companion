import { Info } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { DataSource } from "@/types/app";

export function SourceBanner({
  source,
  message,
}: {
  source?: DataSource;
  message?: string;
}) {
  if (!message && source !== "mock") {
    return null;
  }

  return (
    <Card className="flex items-start gap-3 rounded-3xl border-accent/20 bg-accent-soft/35">
      <Info className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
      <div>
        <p className="text-sm font-medium text-foreground">
          {source === "mock" ? "Demo data active" : "Service notice"}
        </p>
        <p className="text-sm text-muted-foreground">
          {message ?? "Some live transport data could not be loaded right now. Try refreshing in a moment."}
        </p>
      </div>
    </Card>
  );
}
