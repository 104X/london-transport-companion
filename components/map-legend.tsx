"use client";

import { cn } from "@/lib/utils/cn";

export interface MapLegendItem {
  id: string;
  label: string;
  color: string;
  dashArray?: string;
}

export function MapLegend({ items, className }: { items: MapLegendItem[]; className?: string }) {
  if (items.length === 0) {
    return null;
  }

  return (
    <div className={cn("rounded-2xl border border-border/70 bg-card/90 px-3 py-2 shadow-shell backdrop-blur-sm", className)}>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Map key</p>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <div key={item.id} className="inline-flex items-center gap-2 rounded-full bg-background/70 px-2.5 py-1 text-xs text-foreground">
            <span
              aria-hidden="true"
              className="block h-2.5 w-6 rounded-full"
              style={{
                backgroundColor: item.color,
                backgroundImage: item.dashArray
                  ? `repeating-linear-gradient(90deg, ${item.color} 0 10px, transparent 10px 16px)`
                  : undefined,
              }}
            />
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}
