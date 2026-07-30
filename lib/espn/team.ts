import type {
  League,
  PlayerProfile,
  PlayerSeasonStats,
  SeasonRef,
  Team,
  TeamPerformance,
  TeamProfile,
  TeamSeasonStats,
} from "@/lib/types";
import { gameId, teamId } from "./ids";
import { mapStatus } from "./transform";

type EspnTeamCore = {
  id?: string;
  abbreviation?: string;
  displayName?: string;
  shortDisplayName?: string;
  name?: string;
  location?: string;
  color?: string;
  alternateColor?: string;
  logo?: string;
  logos?: Array<{ href?: string }>;
  record?: {
    items?: Array<{
      type?: string;
      summary?: string;
      stats?: Array<{ name?: string; value?: number; displayValue?: string }>;
    }>;
  };
  recordSummary?: string;
  standingSummary?: string;
  nextEvent?: unknown[];
};

function logoOf(t: EspnTeamCore): string | undefined {
  return t.logo ?? t.logos?.[0]?.href;
}

function statValue(
  stats: Array<{ name?: string; value?: number }> | undefined,
  name: string
): number | undefined {
  const hit = stats?.find((s) => s.name === name);
  return typeof hit?.value === "number" ? hit.value : undefined;
}

export function transformEspnTeamCore(
  league: League,
  t: EspnTeamCore
): Team | null {
  if (!t.id) return null;
  const stamp = new Date().toISOString();
  return {
    id: teamId(league, t.id),
    espn_id: t.id,
    league,
    name: t.displayName ?? t.name ?? "Team",
    abbreviation: t.abbreviation ?? "TEAM",
    display_name:
      t.shortDisplayName || t.displayName || t.name || t.abbreviation || "Team",
    logo_url: logoOf(t),
    color: t.color,
    alternate_color: t.alternateColor,
    created_at: stamp,
    updated_at: stamp,
  };
}

export function transformTeamProfile(
  league: League,
  payload: { team?: EspnTeamCore & { franchise?: unknown } }
): TeamProfile | null {
  const raw = payload.team;
  if (!raw) return null;
  const team = transformEspnTeamCore(league, raw);
  if (!team) return null;

  const total =
    raw.record?.items?.find((i) => i.type === "total") ??
    raw.record?.items?.[0];
  const stats = total?.stats;
  const wins = Math.round(statValue(stats, "wins") ?? 0);
  const losses = Math.round(statValue(stats, "losses") ?? 0);
  const ties = Math.round(statValue(stats, "ties") ?? 0);
  const streakVal = statValue(stats, "streak");
  const pf = statValue(stats, "avgPointsFor") ?? statValue(stats, "pointsFor");
  const pa =
    statValue(stats, "avgPointsAgainst") ?? statValue(stats, "pointsAgainst");
  const diff = statValue(stats, "pointDifferential") ?? statValue(stats, "differential");

  const year = new Date().getFullYear();
  const season: SeasonRef = { id: String(year), label: String(year) };

  let streak: string | undefined;
  if (typeof streakVal === "number" && streakVal !== 0) {
    streak = streakVal > 0 ? `W${streakVal}` : `L${Math.abs(streakVal)}`;
  }

  // Prefer summary "0-0" parse if stats are zeroed (offseason).
  if (wins === 0 && losses === 0 && total?.summary) {
    const m = total.summary.match(/(\d+)\s*-\s*(\d+)(?:\s*-\s*(\d+))?/);
    if (m) {
      // keep parsed if non-zero later; still use for display consistency
    }
  }

  const seasonStats: TeamSeasonStats = {
    seasonId: season.id,
    wins,
    losses,
    ties: ties || undefined,
    streak,
    metrics: [
      ...(pf !== undefined
        ? [{ label: "PPG", value: pf.toFixed(1) }]
        : []),
      ...(pa !== undefined
        ? [{ label: "OPP PPG", value: pa.toFixed(1) }]
        : []),
      ...(diff !== undefined
        ? [
            {
              label: "Diff",
              value: diff > 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1),
            },
          ]
        : []),
      ...(raw.standingSummary
        ? [{ label: "Standing", value: raw.standingSummary }]
        : []),
    ],
  };

  return {
    team,
    season,
    seasons: [season],
    seasonStats,
    form: [], // filled from schedule when available
  };
}

export function transformTeamRoster(
  league: League,
  teamAppId: string,
  teamAbbr: string,
  teamLogo: string | undefined,
  teamColor: string | undefined,
  teamAlt: string | undefined,
  payload: {
    athletes?: Array<{
      position?: string;
      items?: Array<{
        id?: string;
        displayName?: string;
        shortName?: string;
        jersey?: string;
        headshot?: { href?: string } | string;
        position?: { abbreviation?: string; displayName?: string };
        experience?: { years?: number };
      }>;
    }>;
  }
): PlayerProfile[] {
  const emptyStats: PlayerSeasonStats = {
    gamesPlayed: 0,
    metrics: [],
  };

  const players: PlayerProfile[] = [];
  for (const group of payload.athletes ?? []) {
    for (const a of group.items ?? []) {
      if (!a.id || !a.displayName) continue;
      const pos =
        a.position?.abbreviation ||
        a.position?.displayName ||
        group.position ||
        "";
      const headshot =
        typeof a.headshot === "string" ? a.headshot : a.headshot?.href;
      players.push({
        id: `${league}-${a.id}`,
        name: a.displayName,
        shortName: a.shortName || a.displayName,
        position: pos,
        league,
        teamId: teamAppId,
        teamAbbr,
        teamLogo,
        teamColor,
        teamAlternateColor: teamAlt,
        headshot,
        jersey: a.jersey,
        seasonStats: emptyStats,
      });
    }
  }
  return players;
}

/**
 * Build TeamPerformance rows from an ESPN team schedule payload.
 */
export function transformTeamSchedule(
  league: League,
  teamAppId: string,
  espnTeamId: string,
  payload: {
    events?: Array<{
      id?: string;
      date?: string;
      competitions?: Array<{
        id?: string;
        date?: string;
        status?: {
          type?: {
            state?: string;
            name?: string;
            description?: string;
            completed?: boolean;
          };
          period?: number;
          displayClock?: string;
        };
        competitors?: Array<{
          id?: string;
          homeAway?: "home" | "away";
          score?: string | number;
          winner?: boolean;
          team?: {
            id?: string;
            abbreviation?: string;
            displayName?: string;
          };
        }>;
      }>;
    }>;
  }
): { performances: TeamPerformance[]; form: Array<"W" | "L" | "T"> } {
  const performances: TeamPerformance[] = [];
  const form: Array<"W" | "L" | "T"> = [];

  for (const event of payload.events ?? []) {
    const comp = event.competitions?.[0];
    if (!comp) continue;
    const status = mapStatus(comp.status ?? {});
    const self = comp.competitors?.find((c) => c.team?.id === espnTeamId);
    const opp = comp.competitors?.find((c) => c.team?.id !== espnTeamId);
    if (!self) continue;

    const homeAway = self.homeAway === "home" ? "home" : "away";
    const teamScore =
      self.score !== undefined && self.score !== ""
        ? parseInt(String(self.score), 10)
        : 0;
    const oppScore =
      opp?.score !== undefined && opp.score !== ""
        ? parseInt(String(opp.score), 10)
        : 0;

    const eventEspnId = event.id ?? comp.id ?? "";
    const gId = eventEspnId ? gameId(league, eventEspnId) : undefined;
    const oppAbbr = opp?.team?.abbreviation ?? "OPP";
    const date = comp.date || event.date || new Date().toISOString();

    let won = false;
    let primaryLine: string;
    if (status === "final") {
      won = Boolean(self.winner) || teamScore > oppScore;
      const tie = teamScore === oppScore;
      if (tie) form.push("T");
      else form.push(won ? "W" : "L");
      primaryLine = `${teamScore}-${oppScore} ${won ? "W" : tie ? "T" : "L"} vs ${oppAbbr}`;
    } else if (status === "live") {
      primaryLine = `LIVE ${teamScore}-${oppScore} vs ${oppAbbr}`;
    } else {
      primaryLine = `vs ${oppAbbr}`;
    }

    performances.push({
      id: gId ?? `${teamAppId}-${date}`,
      teamId: teamAppId,
      gameId: gId,
      date,
      opponentAbbr: oppAbbr,
      homeAway,
      teamScore,
      oppScore,
      won,
      primaryLine,
      stats: {
        status,
      },
    });
  }

  // Schedule is usually chronological; form should be most recent first.
  const completed = performances.filter((p) => p.stats.status === "final");
  const recentForm = [...completed]
    .reverse()
    .slice(0, 5)
    .map((p) =>
      p.teamScore === p.oppScore ? ("T" as const) : p.won ? ("W" as const) : ("L" as const)
    );

  // Sort performances: upcoming soonest first among scheduled, then live, then finals reverse chrono for history tab
  performances.sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  return { performances, form: recentForm.length ? recentForm : form.slice(-5).reverse() };
}
