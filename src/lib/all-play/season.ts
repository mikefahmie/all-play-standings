import { getSupabaseClient } from "@/lib/supabase/server";
import { computeAllPlayRecords, type TeamScore } from "./compute";
import { resolveRelevantScores } from "./current-week";
import { LAST_REGULAR_SEASON_WEEK, isPlayoffsStarted } from "./league-calendar";

export interface SeasonStanding {
  teamId: number;
  teamName: string;
  abbrev: string;
  logoUrl: string | null;
  wins: number;
  losses: number;
  ties: number;
  winPct: number;
  totalPoints: number;
  rank: number;
}

export interface WeeklyScoreRow {
  team_id: number;
  week: number;
  total_points: number;
  /** ESPN's live projected total; only selected by views that show it. */
  projected_points?: number | null;
  is_completed: boolean;
}

export interface TeamRow {
  id: number;
  name: string;
  abbrev: string;
  logo_url: string | null;
}

async function fetchTeamsAndScores(
  leagueId: number,
): Promise<{ teams: TeamRow[]; scoreRows: WeeklyScoreRow[]; currentWeek: number }> {
  const supabase = getSupabaseClient();

  const [
    { data: teamRows, error: teamsError },
    { data: leagueRow, error: leagueError },
    { data: scoreRows, error: scoresError },
  ] = await Promise.all([
    supabase
      .from("teams")
      .select("id, name, abbrev, logo_url")
      .eq("league_id", leagueId),
    supabase
      .from("leagues")
      .select("current_week")
      .eq("id", leagueId)
      .single<{ current_week: number | null }>(),
    supabase
      .from("weekly_scores")
      .select("team_id, week, total_points, is_completed")
      .eq("league_id", leagueId),
  ]);

  if (teamsError) {
    throw new Error(teamsError.message);
  }

  if (leagueError) {
    throw new Error(leagueError.message);
  }

  if (scoresError) {
    throw new Error(scoresError.message);
  }

  const allScoreRows = (scoreRows ?? []) as WeeklyScoreRow[];
  const { currentWeek, scores } = resolveRelevantScores(
    leagueRow?.current_week,
    allScoreRows,
  );

  return {
    teams: (teamRows ?? []) as TeamRow[],
    scoreRows: scores,
    currentWeek,
  };
}

interface AggregateOptions {
  throughWeek?: number;
  /**
   * Include the in-progress current week's live (starter-summed) scores.
   * Never used for playoff seeding — only the standings page's opt-in toggle.
   */
  inProgressWeek?: number;
}

function aggregateStandings(
  teams: TeamRow[],
  scoreRows: WeeklyScoreRow[],
  { throughWeek, inProgressWeek }: AggregateOptions = {},
): SeasonStanding[] {
  const scoresByWeek = new Map<number, TeamScore[]>();
  for (const row of scoreRows) {
    if (!row.is_completed && row.week !== inProgressWeek) continue;
    if (throughWeek !== undefined && row.week > throughWeek) continue;

    const weekScores = scoresByWeek.get(row.week) ?? [];
    weekScores.push({ teamId: row.team_id, totalPoints: row.total_points });
    scoresByWeek.set(row.week, weekScores);
  }

  // A live week where nobody has scored yet (rolled over, no kickoffs) would
  // hand every team N-1 ties — skip it until real points exist.
  if (inProgressWeek !== undefined) {
    const liveScores = scoresByWeek.get(inProgressWeek);
    if (liveScores && liveScores.every((score) => score.totalPoints === 0)) {
      scoresByWeek.delete(inProgressWeek);
    }
  }

  const totals = new Map<
    number,
    { wins: number; losses: number; ties: number; totalPoints: number }
  >();
  for (const team of teams) {
    totals.set(team.id, { wins: 0, losses: 0, ties: 0, totalPoints: 0 });
  }

  for (const weekScores of scoresByWeek.values()) {
    const records = computeAllPlayRecords(weekScores);

    for (const record of records) {
      const totalsEntry = totals.get(record.teamId);
      if (!totalsEntry) continue;

      totalsEntry.wins += record.wins;
      totalsEntry.losses += record.losses;
      totalsEntry.ties += record.ties;
    }

    for (const score of weekScores) {
      const totalsEntry = totals.get(score.teamId);
      if (!totalsEntry) continue;

      totalsEntry.totalPoints += score.totalPoints;
    }
  }

  const standings: SeasonStanding[] = teams.map((team) => {
    const totalsEntry = totals.get(team.id)!;
    const gamesPlayed = totalsEntry.wins + totalsEntry.losses + totalsEntry.ties;

    return {
      teamId: team.id,
      teamName: team.name,
      abbrev: team.abbrev,
      logoUrl: team.logo_url,
      wins: totalsEntry.wins,
      losses: totalsEntry.losses,
      ties: totalsEntry.ties,
      winPct: gamesPlayed > 0 ? totalsEntry.wins / gamesPlayed : 0,
      totalPoints: totalsEntry.totalPoints,
      rank: 0,
    };
  });

  standings.sort((a, b) => {
    if (b.winPct !== a.winPct) return b.winPct - a.winPct;
    return b.totalPoints - a.totalPoints;
  });

  standings.forEach((standing, index) => {
    standing.rank = index + 1;
  });

  return standings;
}

/**
 * Final regular-season standings: completed weeks through
 * LAST_REGULAR_SEASON_WEEK only, never any live or playoff-week scores.
 * The sole source for playoff seeding, and what Season Standings shows once
 * the playoffs have started, so the two can never disagree. During the
 * regular season it is simply the standings from all completed weeks.
 */
export function computeRegularSeasonStandings(
  teams: TeamRow[],
  scoreRows: WeeklyScoreRow[],
): SeasonStanding[] {
  return aggregateStandings(teams, scoreRows, { throughWeek: LAST_REGULAR_SEASON_WEEK });
}

export async function computeSeasonStandings(
  leagueId: number,
): Promise<SeasonStanding[]> {
  const { teams, scoreRows } = await fetchTeamsAndScores(leagueId);
  return computeRegularSeasonStandings(teams, scoreRows);
}

export type Trend = "up" | "down" | "flat" | null;

export interface SeasonStandingWithTrend extends SeasonStanding {
  trend: Trend;
}

function attachTrend(
  standings: SeasonStanding[],
  priorStandings: SeasonStanding[] | null,
): SeasonStandingWithTrend[] {
  if (!priorStandings) {
    return standings.map((standing) => ({ ...standing, trend: null }));
  }

  const priorRankByTeam = new Map(
    priorStandings.map((standing) => [standing.teamId, standing.rank]),
  );

  return standings.map((standing) => {
    const priorRank = priorRankByTeam.get(standing.teamId);
    let trend: Trend = null;

    if (priorRank !== undefined) {
      if (standing.rank < priorRank) trend = "up";
      else if (standing.rank > priorRank) trend = "down";
      else trend = "flat";
    }

    return { ...standing, trend };
  });
}

export interface SeasonStandingsResult {
  standings: SeasonStandingWithTrend[];
  standingsExcludingCurrentWeek: SeasonStandingWithTrend[] | null;
  currentWeek: number;
  /**
   * True once the playoffs have started: `standings` are the frozen final
   * regular-season standings and no live/in-progress view exists.
   */
  isFinal: boolean;
}

export function buildSeasonStandings(
  teams: TeamRow[],
  scoreRows: WeeklyScoreRow[],
  currentWeek: number,
): SeasonStandingsResult {
  if (isPlayoffsStarted(currentWeek)) {
    const finalStandings = computeRegularSeasonStandings(teams, scoreRows);
    const priorStandings =
      LAST_REGULAR_SEASON_WEEK > 1
        ? aggregateStandings(teams, scoreRows, { throughWeek: LAST_REGULAR_SEASON_WEEK - 1 })
        : null;

    return {
      standings: attachTrend(finalStandings, priorStandings),
      standingsExcludingCurrentWeek: null,
      currentWeek,
      isFinal: true,
    };
  }

  const standings = aggregateStandings(teams, scoreRows, { inProgressWeek: currentWeek });

  let priorStandings: SeasonStanding[] | null = null;
  let standingsExcludingCurrentWeek: SeasonStandingWithTrend[] | null = null;

  if (currentWeek > 1) {
    priorStandings = aggregateStandings(teams, scoreRows, { throughWeek: currentWeek - 1 });
    const twoWeeksAgoStandings =
      currentWeek > 2
        ? aggregateStandings(teams, scoreRows, { throughWeek: currentWeek - 2 })
        : null;
    standingsExcludingCurrentWeek = attachTrend(priorStandings, twoWeeksAgoStandings);
  }

  const standingsWithTrend = attachTrend(standings, priorStandings);

  return {
    standings: standingsWithTrend,
    standingsExcludingCurrentWeek,
    currentWeek,
    isFinal: false,
  };
}

export async function getSeasonStandingsWithTrend(
  leagueId: number,
): Promise<SeasonStandingsResult> {
  const { teams, scoreRows, currentWeek } = await fetchTeamsAndScores(leagueId);
  return buildSeasonStandings(teams, scoreRows, currentWeek);
}
