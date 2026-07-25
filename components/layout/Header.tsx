"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Search, User } from "lucide-react";
import { isNavItemActive, NAV_ITEMS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { NAV_ICONS } from "./navIcons";

/**
 * Top bar. On mobile it's just the wordmark plus quick actions (navigation
 * lives in the bottom bar); from `md` up it carries the primary nav inline.
 *
 * A top bar rather than a sidebar is deliberate: horizontal space on desktop
 * is what the card grid wants, and a 240px rail would cost a whole column.
 */
export function Header() {
  const router = useRouter();
  const pathname = usePathname();

  // Profile has its own icon button on the right, so it's excluded from the
  // inline list to avoid showing it twice.
  const inlineItems = NAV_ITEMS.filter((item) => item.href !== "/profile");

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/5 bg-black/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1680px] items-center justify-between gap-4 px-4 md:px-6 lg:h-16 lg:px-8">
        <div className="flex min-w-0 items-center gap-6">
          <Link
            href="/scores"
            className="text-lg font-semibold tracking-tight transition-opacity hover:opacity-80"
          >
            Sports
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {inlineItems.map((item) => {
              const Icon = NAV_ICONS[item.icon];
              const active = isNavItemActive(item, pathname);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-white/10 text-foreground"
                      : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1">
          {/* Search is a tab on mobile, so this shortcut is desktop-only. */}
          <Link
            href="/search"
            aria-label="Search"
            className="hidden h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground md:flex"
          >
            <Search className="h-[18px] w-[18px]" />
          </Link>

          <button
            type="button"
            onClick={() => router.push("/profile")}
            aria-label="Profile"
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-white/5",
              pathname.startsWith("/profile")
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <User className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
