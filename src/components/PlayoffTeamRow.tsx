"use client";

import { PlayoffStatusChip, playoffStatusClasses } from "@/components/PlayoffResultRow";
import { TeamLineupPanel, useTeamLineup } from "@/components/TeamLineup";
import { TeamLogo } from "@/components/TeamLogo";
import { formatPoints } from "@/lib/all-play/format";
import type { PlayoffTeamResult } from "@/lib/all-play/playoffs";

export function PlayoffTeamRow({
  rank,
  team,
  week,
  advanceCount,
  isComplete,
  isCurrentWeek,
  isTiedOnWeekPoints,
}: {
  rank: number;
  team: PlayoffTeamResult;
  week: number;
  advanceCount: number;
  isComplete: boolean;
  isCurrentWeek: boolean;
  isTiedOnWeekPoints: boolean;
}) {
  const { expanded, toggle, boxscore } = useTeamLineup(week, team.espnTeamId, isCurrentWeek);

  // Season points break exact week-score ties, so highlight them when the
  // week score alone doesn't separate this team from a neighbor.
  const seasonColor = isTiedOnWeekPoints ? "text-accent" : "text-muted";
  const cutoffLabel = !isComplete
    ? "Cutoff"
    : advanceCount === 1
      ? "Champion"
      : "Advances";

  return (
    <>
      <div
        className={`rounded border bg-[image:var(--gradient-surface)] ${playoffStatusClasses(team.advanced, isComplete)}`}
      >
        <button
          type="button"
          onClick={toggle}
          aria-expanded={expanded}
          disabled={!isCurrentWeek}
          title={isCurrentWeek ? undefined : "Lineup only available for the current week"}
          className="flex w-full items-center gap-3 px-4 py-3 text-left disabled:cursor-default"
        >
          <span className="font-display text-2xl font-bold tabular-nums text-foreground">
            {rank}
          </span>
          <div className="min-w-0 flex-1">
            <span className="flex items-center gap-3">
              <TeamLogo logoUrl={team.logoUrl} abbrev={team.abbrev} />
              <span className="min-w-0">
                <span className="flex items-center gap-2">
                  <span className="truncate font-semibold text-foreground">
                    {team.teamName}
                  </span>
                  {isComplete && (
                    <PlayoffStatusChip
                      advanced={team.advanced}
                      isChampionRound={advanceCount === 1}
                    />
                  )}
                </span>
                <span className="text-xs text-muted">{team.abbrev}</span>
              </span>
            </span>
          </div>
          <div className="flex shrink-0 items-end gap-4">
            <div className="hidden flex-col items-end gap-0.5 sm:flex">
              <span className="text-[10px] uppercase tracking-wide text-muted">Season</span>
              <span className={`font-mono text-sm tabular-nums ${seasonColor}`}>
                {formatPoints(team.seasonPoints)}
              </span>
            </div>
            <div className="flex flex-col items-end gap-0.5">
              <span className="text-[10px] uppercase tracking-wide text-muted">
                Week Points
              </span>
              <span className="font-display text-2xl font-bold tabular-nums text-foreground">
                {formatPoints(team.weekPoints)}
              </span>
              {team.projectedPoints !== null && (
                <span className="font-mono text-xs tabular-nums text-muted">
                  Proj {formatPoints(team.projectedPoints)}
                </span>
              )}
              <span className={`font-mono text-xs tabular-nums sm:hidden ${seasonColor}`}>
                {formatPoints(team.seasonPoints)} pts
              </span>
            </div>
          </div>
        </button>

        {expanded && <TeamLineupPanel boxscore={boxscore} />}
      </div>
      {rank === advanceCount && (
        <div className="flex items-center gap-3" aria-hidden="true">
          <div className="h-0.5 flex-1 rounded bg-accent" />
          <span className="text-[10px] font-bold uppercase tracking-wide text-accent">
            {cutoffLabel}
          </span>
          <div className="h-0.5 flex-1 rounded bg-accent" />
        </div>
      )}
    </>
  );
}
