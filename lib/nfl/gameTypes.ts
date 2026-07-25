import { NFLGameType, ESPNGame } from "../types";

/** NFL season type constants */
const SEASON_TYPE = {
  PRESEASON: 1,
  REGULAR: 2,
  POSTSEASON: 3,
} as const;

/** NFL playoff week constants */
const PLAYOFF_WEEKS = {
  SUPER_BOWL: 5,
  CONFERENCE: 4,
  DIVISIONAL: 3,
  WILD_CARD_MAX: 2,
} as const;

/**
 * Determines the NFL game type based on game metadata
 * @param game - ESPN game data
 * @param dayOfWeek - Day of week (0-6, where 0=Sunday)
 * @returns NFLGameType classification
 */
export function determineNFLGameType(
  game: ESPNGame,
  dayOfWeek: number
): NFLGameType {
  const seasonType = game.season?.type ?? SEASON_TYPE.REGULAR;
  const broadcasts = game.competitions?.[0]?.broadcasts?.[0]?.names ?? [];

  // Postseason games
  if (seasonType === SEASON_TYPE.POSTSEASON) {
    const week = game.week?.number ?? 1;

    if (week === PLAYOFF_WEEKS.SUPER_BOWL) {
      return "super_bowl";
    }

    if (week === PLAYOFF_WEEKS.CONFERENCE) {
      return "conference";
    }

    if (week === PLAYOFF_WEEKS.DIVISIONAL) {
      return "divisional";
    }

    if (week <= PLAYOFF_WEEKS.WILD_CARD_MAX) {
      return "wild_card";
    }
  }

  // Regular season special games
  // Monday Night Football (day 1 = Monday)
  if (dayOfWeek === 1) {
    // Check if it's actually MNF (ESPN broadcast)
    const isMNF = broadcasts.some((b) => b.toLowerCase().includes("espn"));
    if (isMNF) {
      return "mnf";
    }
  }

  // Thursday Night Football (day 4 = Thursday)
  if (dayOfWeek === 4) {
    // TNF is typically Amazon Prime or NFL Network
    const isTNF = broadcasts.some(
      (b) =>
        b.toLowerCase().includes("amazon") ||
        b.toLowerCase().includes("prime") ||
        b.toLowerCase().includes("nfl network")
    );
    if (isTNF) {
      return "tnf";
    }
  }

  return "regular";
}

/**
 * Gets the week display label for NFL games
 * @param seasonType - Season type (1=preseason, 2=regular, 3=postseason)
 * @param week - Week number
 * @param gameType - Game type classification
 * @returns Display string (e.g., "W18", "WC", "SB")
 */
export function getWeekLabel(
  seasonType: number,
  week: number,
  gameType: NFLGameType
): string {
  // Postseason labels
  if (seasonType === SEASON_TYPE.POSTSEASON) {
    switch (gameType) {
      case "wild_card":
        return "WC";
      case "divisional":
        return "DIV";
      case "conference":
        return "CONF";
      case "super_bowl":
        return "SB";
      default:
        return `P${week}`;
    }
  }

  // Preseason
  if (seasonType === SEASON_TYPE.PRESEASON) {
    return `PRE${week}`;
  }

  // Regular season
  return `W${week}`;
}

/**
 * Gets the badge image path for special NFL games
 * @param gameType - Game type classification
 * @returns Path to badge image or null if no badge
 */
export function getBadgePath(gameType: NFLGameType): string | null {
  switch (gameType) {
    case "mnf":
      return "/nfl/mnf.png";
    case "tnf":
      return "/nfl/tnf.png";
    case "wild_card":
      return "/nfl/wildcard.png";
    case "divisional":
      return "/nfl/divisional.png";
    case "conference":
      return "/nfl/conference.png";
    case "super_bowl":
      return "/nfl/superbowl.png";
    default:
      return null;
  }
}
