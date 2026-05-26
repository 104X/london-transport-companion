import Link from "next/link";
import { Route } from "lucide-react";

import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { ThemeToggle } from "@/components/theme-toggle";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-radial-shell">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 pb-28 pt-4 sm:px-6 lg:px-8">
        <header className="sticky top-0 z-30 mb-4 flex items-center justify-between rounded-[28px] border border-border/60 bg-background/85 px-4 py-3 shadow-shell backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
              <Route className="h-5 w-5" />
            </div>
            <div>
              <Link href="/" className="font-display text-lg font-semibold tracking-tight">
                London Transit Companion
              </Link>
              <p className="text-xs text-muted-foreground">Independent journey planning for London.</p>
            </div>
          </div>
          <ThemeToggle />
        </header>
        <main className="flex-1">{children}</main>
        <footer className="mt-8 px-2 pb-4 text-center text-xs text-muted-foreground">
          <p>This is an independent app and is not affiliated with or endorsed by Transport for London.</p>
          <p>Powered by Transport for London open data.</p>
        </footer>
      </div>
      <MobileBottomNav />
    </div>
  );
}
