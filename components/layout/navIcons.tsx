import { Home, Search, TrendingUp, User, type LucideIcon } from "lucide-react";
import type { NavIconKey } from "@/lib/constants";

/**
 * Maps the string icon keys in `NAV_ITEMS` to components.
 *
 * The constant stays a plain data module (no React imports) so it can be read
 * from server code; the mapping to actual icons happens here.
 */
export const NAV_ICONS: Record<NavIconKey, LucideIcon> = {
  scores: Home,
  search: Search,
  bets: TrendingUp,
  profile: User,
};
