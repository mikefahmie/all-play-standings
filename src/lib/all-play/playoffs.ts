import { getSupabaseClient } from "@/lib/supabase/server";
import { computeAllPlayRecords, type TeamScore } from "./compute";
import { resolveRelevantScores } from "./current-week";
import { isPlayoffsStarted, PLAYOFF_SPOTS, PLAYOFFS_START_WEEK } from "./league-calendar";
import {
  computeRegularSeasonStandings,
  type TeamRow,
  type WeeklyScoreRow,
} from "./season";

const ROUNDS = [
  { week: PLAYOFFS_START_WEEK, label: "Round 1", advanceCount: 4 },
  { week: PLAYOFFS_START_WEEK + 1, label: "Round 2", advanceCount: 2 },
  { week: PLAYOFFS_START_WEEK + 2, label: "Round 3", advanceCount: 1 },
] as const;

type PlayoffTeamRowSource = TeamRow & { espn_team_id: number };

export interface PlayoffTeamResult {
  teamId: number;
  espnTeamId: number;
  teamName: string;
  abbrev: string;
  logoUrl: string | null;
  weekPoints: number;
  /** ESPN's live projected total; only set for the in-progress current round. */
  projectedPoints: number | null;
  seasonPoints: number;
  /** Final regular-season all-play record (the basis for seeding). */
  regularSeasonRecord: { wins: number; losses: number; ties: number; rank: number };
  advanced: boolean;
}

export interface PlayoffRound {
  week: number;
  label: string;
  advanceCount: number;
  isStarted: boolean;
  isComplete: boolean;
  teams: PlayoffTeamResult[];
}

export interface PlayoffData {
  currentWeek: number;
  rounds: PlayoffRound[];
  champion: PlayoffTeamResult | null;
}

export async function getPlayoffData(leagueId: number): Promise<PlayoffData | null> {
  const supabase = getSupabaseClient();

  const [
    { data: teamRows, error: teamsError },
    { data: leagueRow, error: leagueError },
    { data: scoreRows, error: scoresError },
  ] = await Promise.all([
    supabase
      .from("teams")
      .select("id, espn_team_id, name, abbrev, logo_url")
      .eq("league_id", leagueId),
    supabase
      .from("leagues")
      .select("current_week")
      .eq("id", leagueId)
      .single<{ current_week: number | null }>(),
    supabase
      .from("weekly_scores")
      .select("team_id, week, total_points, projected_points, is_completed")
      .eq("league_id", leagueId),
  ]);

  if (teamsError) throw new Error(teamsError.message);
  if (leagueError) throw new Error(leagueError.message);
  if (scoresError) throw new Error(scoresError.message);

  return buildPlayoffData(
    (teamRows ?? []) as PlayoffTeamRowSource[],
    (scoreRows ?? []) as WeeklyScoreRow[],
    leagueRow?.current_week,
  );
}

export function buildPlayoffData(
  teams: PlayoffTeamRowSource[],
  allScores: WeeklyScoreRow[],
  currentWeekFromLeague: number | null | undefined,
): PlayoffData | null {
  const { currentWeek, scores } = resolveRelevantScores(currentWeekFromLeague, allScores);

  if (!isPlayoffsStarted(currentWeek)) {
    return null;
  }

  const teamById = new Map(teams.map((team) => [team.id, team]));
  const seasonPointsByTeam = new Map<number, number>();
  for (const row of scores) {
    if (!row.is_completed) continue;
    seasonPointsByTeam.set(
      row.team_id,
      (seasonPointsByTeam.get(row.team_id) ?? 0) + row.total_points,
    );
  }

  const scoresByWeek = new Map<number, Map<number, WeeklyScoreRow>>();
  for (const row of scores) {
    const weekRows = scoresByWeek.get(row.week) ?? new Map<number, WeeklyScoreRow>();
    weekRows.set(row.team_id, row);
    scoresByWeek.set(row.week, weekRows);
  }

  // Seeded from the final regular-season standings only (the same function
  // Season Standings shows), so playoff-week scores can never reshuffle the
  // field once a round completes.
  const seasonStandings = computeRegularSeasonStandings(teams, scores);
  let field = seasonStandings.slice(0, PLAYOFF_SPOTS).map((standing) => standing.teamId);
  const standingByTeam = new Map(seasonStandings.map((standing) => [standing.teamId, standing]));

  const rounds: PlayoffRound[] = [];
  let champion: PlayoffTeamResult | null = null;

  for (const roundDef of ROUNDS) {
    const weekRows = scoresByWeek.get(roundDef.week);
    const isStarted = field.some((teamId) => weekRows?.has(teamId));

    if (!isStarted) {
      rounds.push({
        week: roundDef.week,
        label: roundDef.label,
        advanceCount: roundDef.advanceCount,
        isStarted: false,
        isComplete: false,
        teams: [],
      });
      break;
    }

    const teamScores: TeamScore[] = field.map((teamId) => ({
      teamId,
      totalPoints: weekRows?.get(teamId)?.total_points ?? 0,
    }));
    const records = computeAllPlayRecords(teamScores);
    const winsByTeam = new Map(records.map((record) => [record.teamId, record.wins]));

    const ranked = field
      .map((teamId) => ({
        teamId,
        weekPoints: weekRows?.get(teamId)?.total_points ?? 0,
        seasonPoints: seasonPointsByTeam.get(teamId) ?? 0,
        wins: winsByTeam.get(teamId) ?? 0,
      }))
      .sort((a, b) => {
        if (b.weekPoints !== a.weekPoints) return b.weekPoints - a.weekPoints;
        return b.seasonPoints - a.seasonPoints;
      });

    const isComplete = field.every((teamId) => weekRows?.get(teamId)?.is_completed);
    const showProjections = roundDef.week === currentWeek && !isComplete;

    const teamResults: PlayoffTeamResult[] = ranked.map((entry, index) => {
      const team = teamById.get(entry.teamId);
      const standing = standingByTeam.get(entry.teamId);
      return {
        teamId: entry.teamId,
        espnTeamId: team?.espn_team_id ?? 0,
        teamName: team?.name ?? "Unknown",
        abbrev: team?.abbrev ?? "???",
        logoUrl: team?.logo_url ?? null,
        weekPoints: entry.weekPoints,
        projectedPoints: showProjections
          ? weekRows?.get(entry.teamId)?.projected_points ?? null
          : null,
        seasonPoints: entry.seasonPoints,
        regularSeasonRecord: {
          wins: standing?.wins ?? 0,
          losses: standing?.losses ?? 0,
          ties: standing?.ties ?? 0,
          rank: standing?.rank ?? 0,
        },
        advanced: isComplete && index < roundDef.advanceCount,
      };
    });

    rounds.push({
      week: roundDef.week,
      label: roundDef.label,
      advanceCount: roundDef.advanceCount,
      isStarted: true,
      isComplete,
      teams: teamResults,
    });

    if (!isComplete) break;

    if (roundDef.advanceCount === 1) {
      champion = teamResults[0] ?? null;
      break;
    }

    field = teamResults.slice(0, roundDef.advanceCount).map((result) => result.teamId);
  }

  return { currentWeek, rounds, champion };
}
