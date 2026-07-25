import type { BettingConsensus, Game } from "@/lib/types";
import { calculateImpliedProbability } from "@/lib/utils";

/**
 * Resolve "where is the market on this game" for display.
 *
 * Preference order:
 *  1. A real consensus feed, if one is ever connected (`game.consensus`).
 *  2. Win probability derived from the moneyline — real, free, and honest.
 *
 * The two are deliberately the same shape so the card never has to know which
 * it got, and connecting a paid feed later needs no UI change.
 */
export function resolveConsensus(game: Game): BettingConsensus | null {
  if (game.consensus) return game.consensus;

  const { odds_home_ml: home, odds_away_ml: away } = game;
  if (typeof home !== "number" || typeof away !== "number") return null;

  const homeRaw = calculateImpliedProbability(home);
  const awayRaw = calculateImpliedProbability(away);
  const overround = homeRaw + awayRaw;
  if (!Number.isFinite(overround) || overround <= 0) return null;

  /*
   * Both sides' implied probabilities sum to more than 1 — that surplus is the
   * book's margin. Dividing by the total removes it, so the two numbers we show
   * actually add to 100%. Without this the bar would either overflow or need an
   * arbitrary fudge.
   */
  return {
    home_win_probability: (homeRaw / overround) * 100,
    source: "implied",
  };
}

/** Which side the market favours, or null when the game is a coin flip. */
export function favoredSide(game: Game): "home" | "away" | null {
  if (typeof game.odds_spread === "number" && game.odds_spread !== 0) {
    // The spread is expressed against the home side: negative means home gives
    // points, and giving points is what makes you the favourite.
    return game.odds_spread < 0 ? "home" : "away";
  }

  const consensus = resolveConsensus(game);
  const probability = consensus?.home_win_probability;
  if (typeof probability !== "number" || Math.abs(probability - 50) < 0.5) {
    return null;
  }
  return probability > 50 ? "home" : "away";
}

/** Format a spread from the home team's perspective for a given side. */
export function spreadForSide(
  game: Game,
  side: "home" | "away"
): string | null {
  const spread = game.odds_spread;
  if (typeof spread !== "number") return null;

  const value = side === "home" ? spread : -spread;
  if (value === 0) return "PK";
  return value > 0 ? `+${value}` : `${value}`;
}
