import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[28px] border border-border/60 bg-card/90 p-4 text-card-foreground shadow-shell backdrop-blur-sm",
        className,
      )}
      {...props}
    />
  );
}
