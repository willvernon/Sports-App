"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AllIcon, MeIcon, ScoresIcon, SearchIcon, WatchIcon } from "./icons";

const TABS = [
  { href: "/", label: "All", Icon: AllIcon },
  { href: "/scores", label: "Scores", Icon: ScoresIcon },
  { href: "/search", label: "Search", Icon: SearchIcon },
  { href: "/watch", label: "Watch", Icon: WatchIcon },
  { href: "/me", label: "Me", Icon: MeIcon },
];

/**
 * Five destinations, every one a single tap from anywhere in the app. Search
 * gets a tab of its own rather than living behind a header icon — it's the
 * fastest route to a player or team, so it shouldn't cost an extra hop.
 */
export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--color-line)] bg-[var(--color-ink)]/95 backdrop-blur-xl"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      aria-label="Primary"
    >
      <ul className="mx-auto flex max-w-2xl items-stretch">
        {TABS.map(({ href, label, Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);

          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-[var(--tabbar-h)] flex-col items-center justify-center gap-1 transition-colors ${
                  active ? "text-[var(--color-text)]" : "text-[var(--color-faint)]"
                }`}
              >
                <Icon className="h-[22px] w-[22px]" filled={active} />
                <span className="text-[10px] font-semibold tracking-wide">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
