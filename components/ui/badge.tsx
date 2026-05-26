import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

const toneClasses = {
  neutral: "bg-accent-soft/60 text-foreground",
  good: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
  danger: "bg-danger/15 text-danger",
  info: "bg-sky-500/15 text-sky-600 dark:text-sky-300",
} as const;

export function Badge({
  className,
  tone = "neutral",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof toneClasses }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}
