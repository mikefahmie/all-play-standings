import { PlayoffResultRow } from "@/components/PlayoffResultRow";
import { PlayoffTeamRow } from "@/components/PlayoffTeamRow";
import { TeamLogo } from "@/components/TeamLogo";
import { PLAYOFFS_START_WEEK } from "@/lib/all-play/league-calendar";
import type {
  PlayoffData,
  PlayoffRound,
  PlayoffTeamResult,
} from "@/lib/all-play/playoffs";

const FORMAT_ROUNDS = [
  { week: PLAYOFFS_START_WEEK, label: "Round 1", detail: "All 6 qualifiers play. Bottom 2 scores are cut." },
  { week: PLAYOFFS_START_WEEK + 1, label: "Round 2", detail: "Remaining 4 play. Bottom 2 scores are cut." },
  { week: PLAYOFFS_START_WEEK + 2, label: "Round 3", detail: "Final 2 play. Highest score is champion." },
] as const;

export function PlayoffFormatExplainer() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1 rounded border border-divider bg-[image:var(--gradient-surface)] px-4 py-4 text-center sm:px-6">
        <span className="text-[10px] font-bold uppercase tracking-wide text-accent">
          Playoffs Begin Week {PLAYOFFS_START_WEEK}
        </span>
        <p className="text-sm text-muted">
          The top 6 teams by <span className="text-foreground">all-play record</span> —
          not ESPN&apos;s standings — make the field. No byes: every team left plays
          every round.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        {FORMAT_ROUNDS.map((round) => (
          <div
            key={round.week}
            className="flex items-center gap-4 rounded border border-divider bg-[image:var(--gradient-surface)] px-4 py-3"
          >
            <div className="flex shrink-0 flex-col items-center">
              <span className="font-display text-2xl font-bold tabular-nums text-foreground">
                {round.week}
              </span>
              <span className="text-[10px] uppercase tracking-wide text-muted">Week</span>
            </div>
            <div className="min-w-0 flex-1">
              <span className="block font-semibold text-foreground">{round.label}</span>
              <span className="block text-sm text-muted">{round.detail}</span>
            </div>
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-muted">
        Each round is decided by that week&apos;s score only — season totals only break ties.
      </p>
    </div>
  );
}

export function PlayoffRounds({ data }: { data: PlayoffData }) {
  const { currentWeek, rounds, champion } = data;
  // Newest round on top. The newest round that has started is featured in
  // full; every earlier round is complete and shows as a collapsible summary,
  // expanded by default.
  const newestFirst = [...rounds].reverse();
  const featured = newestFirst.find((round) => round.isStarted);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10">
      <p className="text-center text-sm text-muted">
        Seeded by <span className="text-foreground">all-play record</span>, not ESPN&apos;s
        standings. No byes — each round is decided by that week&apos;s score only. Ties
        go to <span className="text-foreground">season points</span>.
      </p>

      {champion && (
        <div className="flex flex-col items-center gap-2 rounded border border-accent bg-[image:var(--gradient-surface)] px-4 py-6 text-center">
          <span className="text-[10px] font-bold uppercase tracking-wide text-accent">
            League Champion
          </span>
          <span className="flex items-center gap-3">
            <TeamLogo logoUrl={champion.logoUrl} abbrev={champion.abbrev} />
            <span className="font-display text-2xl font-bold text-foreground">
              {champion.teamName}
            </span>
          </span>
        </div>
      )}

      {newestFirst.map((round) => {
        if (round.isStarted && round !== featured) {
          return <PastRound key={round.week} round={round} />;
        }

        return (
          <div key={round.week} className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-foreground">
              <span>
                {round.label}{" "}
                <span className="text-sm font-normal text-muted">Week {round.week}</span>
              </span>
              {round.isStarted && <RoundTag isComplete={round.isComplete} />}
            </h2>
  
            {!round.isStarted ? (
              <p className="text-sm text-muted">Not started yet.</p>
            ) : (
              round.teams.map((team, index) => (
                <PlayoffTeamRow
                  key={team.teamId}
                  rank={index + 1}
                  team={team}
                  week={round.week}
                  advanceCount={round.advanceCount}
                  isComplete={round.isComplete}
                  isCurrentWeek={round.week === currentWeek}
                  isTiedOnWeekPoints={isTiedWithNeighbor(round.teams, index)}
                />
              ))
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Whether a team's week score exactly matches the team ranked just above or
 * below it, so season points decided the order. A 0.00 "tie" just means
 * nobody has scored yet, so it isn't worth calling out.
 */
function isTiedWithNeighbor(teams: PlayoffTeamResult[], index: number): boolean {
  const team = teams[index];
  return (
    team.weekPoints !== 0 &&
    [teams[index - 1], teams[index + 1]].some(
      (other) => other && other.weekPoints === team.weekPoints,
    )
  );
}

function RoundTag({ isComplete }: { isComplete: boolean }) {
  return isComplete ? (
    <span className="rounded bg-divider px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">
      Final
    </span>
  ) : (
    <span className="rounded bg-live/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-live">
      Current
    </span>
  );
}

function PastRound({ round }: { round: PlayoffRound }) {
  const advancedCount = round.teams.filter((team) => team.advanced).length;
  const outCount = round.teams.length - advancedCount;
  const isChampionRound = round.advanceCount === 1;

  return (
    <details open className="group rounded border border-divider bg-[image:var(--gradient-surface)]">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded px-4 py-3 focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-bold tracking-tight text-foreground">
              {round.label}{" "}
              <span className="text-sm font-normal text-muted">Week {round.week}</span>
            </span>
            <RoundTag isComplete />
          </span>
          <span className="text-xs text-muted">
            <span className="text-positive">
              {isChampionRound ? "Champion" : `${advancedCount} advanced`}
            </span>
            {" · "}
            <span className="text-error">{outCount} out</span>
          </span>
        </span>
        <span className="shrink-0 whitespace-nowrap rounded bg-divider px-2.5 py-1 text-xs font-semibold tracking-tight text-foreground transition-colors group-hover:bg-foreground/20 group-open:bg-foreground group-open:text-background group-open:group-hover:bg-foreground/90 sm:px-3 sm:text-sm">
          <span className="group-open:hidden">Show</span>
          <span className="hidden group-open:inline">Hide</span>
        </span>
      </summary>
      <div className="flex flex-col gap-1.5 border-t border-divider px-3 py-3">
        {round.teams.map((team, index) => (
          <PlayoffResultRow
            key={team.teamId}
            rank={index + 1}
            team={team}
            isChampionRound={isChampionRound}
            isTiedOnWeekPoints={isTiedWithNeighbor(round.teams, index)}
          />
        ))}
      </div>
    </details>
  );
}
