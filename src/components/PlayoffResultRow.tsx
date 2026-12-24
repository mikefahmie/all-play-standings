import { TeamLogo } from "@/components/TeamLogo";
import { formatPoints } from "@/lib/all-play/format";
import type { PlayoffTeamResult } from "@/lib/all-play/playoffs";

/**
 * Green (advanced) / red (eliminated) marking for a finished round. Live
 * rounds get no marking — "currently above the cutoff" isn't "advanced".
 */
export function playoffStatusClasses(advanced: boolean, isComplete: boolean): string {
  if (!isComplete) return "border-divider";
  return advanced
    ? "border-divider border-l-4 border-l-positive bg-positive/5"
    : "border-divider border-l-4 border-l-error bg-error/5 opacity-60";
}

export function PlayoffStatusChip({
  advanced,
  isChampionRound,
}: {
  advanced: boolean;
  isChampionRound: boolean;
}) {
  const label = advanced ? (isChampionRound ? "Champ" : "Adv") : "Out";
  const color = advanced ? "bg-positive/10 text-positive" : "bg-error/10 text-error";
  return (
    <span
      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${color}`}
    >
      {label}
    </span>
  );
}

/** Compact, read-only row for a completed past round. */
export function PlayoffResultRow({
  rank,
  team,
  isChampionRound,
  isTiedOnWeekPoints,
}: {
  rank: number;
  team: PlayoffTeamResult;
  isChampionRound: boolean;
  isTiedOnWeekPoints: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-3 rounded border px-3 py-2 ${playoffStatusClasses(team.advanced, true)}`}
    >
      <span className="w-5 text-center font-display text-lg font-bold tabular-nums text-foreground">
        {rank}
      </span>
      <TeamLogo logoUrl={team.logoUrl} abbrev={team.abbrev} />
      <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
        {team.teamName}
      </span>
      <PlayoffStatusChip advanced={team.advanced} isChampionRound={isChampionRound} />
      <span className="flex min-w-16 shrink-0 flex-col items-end">
        <span className="font-display text-lg font-bold tabular-nums text-foreground">
          {formatPoints(team.weekPoints)}
        </span>
        {/* Season points broke the tie, so show what decided the order. */}
        {isTiedOnWeekPoints && (
          <span className="whitespace-nowrap font-mono text-xs tabular-nums text-accent">
            {formatPoints(team.seasonPoints)} pts
          </span>
        )}
      </span>
    </div>
  );
}
