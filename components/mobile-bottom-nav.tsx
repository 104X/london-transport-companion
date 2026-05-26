"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Compass, MapPinned, Signal } from "lucide-react";

import { cn } from "@/lib/utils/cn";

const items = [
  { href: "/", label: "Plan", icon: Compass },
  { href: "/stops", label: "Stops", icon: MapPinned },
  { href: "/status", label: "Status", icon: Signal },
  { href: "/saved", label: "Saved", icon: Bookmark },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/95 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 backdrop-blur xl:hidden"
      aria-label="Primary"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-4 gap-2">
        {items.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center rounded-2xl text-xs font-medium transition",
                  active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent-soft/40",
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="mb-1 h-4 w-4" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
