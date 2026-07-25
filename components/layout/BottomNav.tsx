"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNavItemActive, NAV_ITEMS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { NAV_ICONS } from "./navIcons";

export function BottomNav() {
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((item) => item.showInBottomNav);

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/5 bg-black/95 backdrop-blur md:hidden"
      aria-label="Primary"
    >
      {/*
        `pb-safe-bottom`, not `safe-bottom`: the Tailwind config extends the
        spacing scale with a `safe-bottom` key, which generates `pb-safe-bottom`
        and friends. A bare `safe-bottom` class is never emitted, so the previous
        markup silently shipped no iOS home-indicator padding at all.
      */}
      <div className="container flex h-16 items-center justify-around px-4 pb-safe-bottom">
        {items.map((item) => {
          const Icon = NAV_ICONS[item.icon];
          const active = isNavItemActive(item, pathname);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[44px] min-w-[60px] flex-col items-center justify-center gap-1 transition-colors",
                active
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="text-xs">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
