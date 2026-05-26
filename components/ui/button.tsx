"use client";

import * as React from "react";

import { cn } from "@/lib/utils/cn";

const variants = {
  primary:
    "bg-accent text-accent-foreground shadow-sm hover:bg-accent/90 focus-visible:ring-accent/40",
  secondary:
    "bg-card text-card-foreground ring-1 ring-border hover:bg-accent-soft/40 focus-visible:ring-accent/30",
  ghost:
    "bg-transparent text-foreground hover:bg-accent-soft/40 focus-visible:ring-accent/30",
  danger:
    "bg-danger/10 text-danger ring-1 ring-danger/20 hover:bg-danger/15 focus-visible:ring-danger/30",
} as const;

const sizes = {
  default: "h-11 px-4 text-sm",
  sm: "h-9 px-3 text-sm",
  icon: "h-11 w-11",
} as const;

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "default", type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-2xl font-medium transition focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  ),
);

Button.displayName = "Button";
