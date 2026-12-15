/**
 * Single source of truth for where the regular season ends and the playoffs
 * begin. Season Standings freeze after LAST_REGULAR_SEASON_WEEK, playoff
 * seeding uses only weeks up to it, and the Week tab switches to its
 * "playoffs have started" state from PLAYOFFS_START_WEEK on.
 */
export const LAST_REGULAR_SEASON_WEEK = 14;

export const PLAYOFFS_START_WEEK = LAST_REGULAR_SEASON_WEEK + 1;

export const PLAYOFF_SPOTS = 6;

export function isPlayoffsStarted(currentWeek: number): boolean {
  return currentWeek >= PLAYOFFS_START_WEEK;
}
