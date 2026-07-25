import type { UserBet, Game, BetStatus, ParlayLeg } from "../types";

// Convert American odds to decimal odds
export function americanToDecimal(odds: number): number {
  if (odds > 0) {
    return odds / 100 + 1;
  } else {
    return 100 / Math.abs(odds) + 1;
  }
}

// Convert decimal odds to American odds
export function decimalToAmerican(decimal: number): number {
  if (decimal >= 2) {
    return Math.round((decimal - 1) * 100);
  } else {
    return Math.round(-100 / (decimal - 1));
  }
}

export function calculatePotentialWin(amount: number, odds: number): number {
  if (odds > 0) {
    return (amount * odds) / 100;
  } else {
    return (amount * 100) / Math.abs(odds);
  }
}

// Validate bet inputs
export function validateBetAmount(amount: number): boolean {
  return amount > 0 && !isNaN(amount) && isFinite(amount);
}

export function validateOdds(odds: number): boolean {
  return odds !== 0 && !isNaN(odds) && isFinite(odds);
}

export function validateLine(line: number | undefined): boolean {
  if (line === undefined) return true;
  return !isNaN(line) && isFinite(line);
}

export function calculatePayout(amount: number, odds: number): number {
  return amount + calculatePotentialWin(amount, odds);
}

export function calculateLiveResult(
  bet: UserBet,
  game?: Game
): {
  status: BetStatus;
  resultAmount: number;
} {
  // Parlay bets need special handling
  if (bet.bet_type === "parlay") {
    return calculateParlayResult(bet);
  }

  // Prop bets can't be auto-calculated, use stored result
  if (bet.bet_type === "prop") {
    return calculatePropResult(bet);
  }

  if (!game || game.status !== "final") {
    return { status: "pending", resultAmount: 0 };
  }

  const homeScore = game.home_score || 0;
  const awayScore = game.away_score || 0;

  switch (bet.bet_type) {
    case "moneyline":
      return calculateMoneylineResult(bet, homeScore, awayScore);
    case "spread":
      return calculateSpreadResult(bet, homeScore, awayScore);
    case "total":
      return calculateTotalResult(bet, homeScore, awayScore);
    default:
      return { status: "pending", resultAmount: 0 };
  }
}

function calculateMoneylineResult(
  bet: UserBet,
  homeScore: number,
  awayScore: number
): { status: BetStatus; resultAmount: number } {
  const isHomeTeam = bet.team_id === bet.game?.home_team_id;
  const didWin = isHomeTeam ? homeScore > awayScore : awayScore > homeScore;

  if (homeScore === awayScore) {
    return { status: "push", resultAmount: 0 };
  }

  if (didWin) {
    const profit = calculatePotentialWin(bet.amount, bet.odds);
    return { status: "won", resultAmount: profit };
  } else {
    return { status: "lost", resultAmount: -bet.amount };
  }
}

function calculateSpreadResult(
  bet: UserBet,
  homeScore: number,
  awayScore: number
): { status: BetStatus; resultAmount: number } {
  if (!bet.line) {
    return { status: "pending", resultAmount: 0 };
  }

  const isHomeTeam = bet.team_id === bet.game?.home_team_id;
  const adjustedHomeScore = homeScore + (isHomeTeam ? bet.line : -bet.line);

  if (adjustedHomeScore === awayScore) {
    return { status: "push", resultAmount: 0 };
  }

  const didWin = isHomeTeam
    ? adjustedHomeScore > awayScore
    : awayScore > adjustedHomeScore;

  if (didWin) {
    const profit = calculatePotentialWin(bet.amount, bet.odds);
    return { status: "won", resultAmount: profit };
  } else {
    return { status: "lost", resultAmount: -bet.amount };
  }
}

function calculateTotalResult(
  bet: UserBet,
  homeScore: number,
  awayScore: number
): { status: BetStatus; resultAmount: number } {
  if (!bet.line) {
    return { status: "pending", resultAmount: 0 };
  }

  const totalScore = homeScore + awayScore;

  if (totalScore === bet.line) {
    return { status: "push", resultAmount: 0 };
  }

  const didWin =
    bet.bet_side === "over" ? totalScore > bet.line : totalScore < bet.line;

  if (didWin) {
    const profit = calculatePotentialWin(bet.amount, bet.odds);
    return { status: "won", resultAmount: profit };
  } else {
    return { status: "lost", resultAmount: -bet.amount };
  }
}

// Calculate prop bet result (manual result entry required)
export function calculatePropResult(bet: UserBet): {
  status: BetStatus;
  resultAmount: number;
} {
  // Prop bets must be manually settled
  if (bet.status === "won" && bet.result_amount) {
    return { status: "won", resultAmount: bet.result_amount };
  } else if (bet.status === "lost") {
    return { status: "lost", resultAmount: -bet.amount };
  } else if (bet.status === "push") {
    return { status: "push", resultAmount: 0 };
  }
  return { status: "pending", resultAmount: 0 };
}

// Calculate parlay odds from multiple legs
export function calculateParlayOdds(legs: ParlayLeg[]): number {
  // Convert all odds to decimal, multiply them, then convert back to American
  const decimalOdds = legs.map((leg) => americanToDecimal(leg.odds));
  const combinedDecimal = decimalOdds.reduce((acc, odds) => acc * odds, 1);
  return decimalToAmerican(combinedDecimal);
}

// Calculate parlay result (all legs must win)
export function calculateParlayResult(bet: UserBet): {
  status: BetStatus;
  resultAmount: number;
} {
  // Parlay bets must be manually settled or calculated from leg results
  // For now, use stored status and result_amount
  if (bet.status === "won" && bet.result_amount) {
    return { status: "won", resultAmount: bet.result_amount };
  } else if (bet.status === "lost") {
    return { status: "lost", resultAmount: -bet.amount };
  } else if (bet.status === "push") {
    return { status: "push", resultAmount: 0 };
  }
  return { status: "pending", resultAmount: 0 };
}

export function calculateTotalPL(bets: UserBet[]): {
  total: number;
  pending: number;
  won: number;
  lost: number;
} {
  return bets.reduce(
    (acc, bet) => {
      if (bet.status === "pending") {
        acc.pending += bet.amount;
      } else if (bet.status === "won") {
        acc.won += bet.result_amount || 0;
        acc.total += bet.result_amount || 0;
      } else if (bet.status === "lost") {
        acc.lost += bet.amount;
        acc.total -= bet.amount;
      }
      return acc;
    },
    { total: 0, pending: 0, won: 0, lost: 0 }
  );
}
