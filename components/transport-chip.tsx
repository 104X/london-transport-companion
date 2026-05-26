"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import { getContrastTextColor, getTransportColor, getTransportTint, withAlpha } from "@/lib/tfl/colors";

export function TransportChip({
  label,
  mode,
  lineName,
  variant = "filled",
  className,
}: {
  label: string;
  mode?: string;
  lineName?: string;
  variant?: "filled" | "soft";
  className?: string;
}) {
  const color = getTransportColor(mode, lineName);
  const filled = variant === "filled";

  return (
    <Badge
      className={cn("gap-1.5 border", filled ? "border-transparent" : "", className)}
      style={
        filled
          ? {
              backgroundColor: color,
              color: getContrastTextColor(color),
            }
          : {
              backgroundColor: getTransportTint(mode, lineName, 0.12),
              borderColor: withAlpha(color, 0.32),
              color,
            }
      }
    >
      <span
        aria-hidden="true"
        className="h-2 w-2 rounded-full"
        style={{
          backgroundColor: filled ? getContrastTextColor(color) : color,
          opacity: filled ? 0.92 : 1,
        }}
      />
      {label}
    </Badge>
  );
}
