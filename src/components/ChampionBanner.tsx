import { TeamLogo } from "@/components/TeamLogo";
import { formatOrdinal, formatPoints, formatRecord } from "@/lib/all-play/format";
import type { PlayoffTeamResult } from "@/lib/all-play/playoffs";

function Trophy({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="trophy-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe8a3" />
          <stop offset="45%" stopColor="#f5a524" />
          <stop offset="100%" stopColor="#b8730a" />
        </linearGradient>
      </defs>
      {/* Handles */}
      <path
        d="M16 12H8v6c0 7 5 12 11 13M48 12h8v6c0 7-5 12-11 13"
        fill="none"
        stroke="url(#trophy-gold)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Cup */}
      <path d="M15 8h34v14c0 10-7.5 18-17 18S15 32 15 22V8Z" fill="url(#trophy-gold)" />
      {/* Highlight */}
      <path
        d="M21 12v9c0 5 2.5 9 6 11"
        fill="none"
        stroke="#fff6d6"
        strokeOpacity="0.55"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Stem + base */}
      <path d="M28 40h8v8h-8z" fill="url(#trophy-gold)" />
      <path d="M20 48h24l2 8H18l2-8Z" fill="url(#trophy-gold)" />
      <rect x="16" y="56" width="32" height="4" rx="1" fill="#b8730a" />
    </svg>
  );
}

export function ChampionBanner({ champion }: { champion: PlayoffTeamResult }) {
  return (
    <div className="champion-banner relative isolate overflow-hidden rounded-lg border border-live/60 px-4 py-10 text-center shadow-[var(--shadow-glow-champion)] sm:px-8">
      {/* Spotlight + light sweep */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--color-broadcast-live)_28%,transparent),transparent_65%),var(--gradient-surface)]"
      />
      <div aria-hidden="true" className="champion-sweep absolute inset-0 -z-10" />

      <div className="flex flex-col items-center gap-4">
        <Trophy className="champion-trophy h-20 w-20 drop-shadow-[0_0_18px_rgba(245,165,36,0.55)] sm:h-24 sm:w-24" />

        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-live/60 sm:w-16" />
          <span className="text-xs font-bold uppercase tracking-[0.3em] text-live">
            League Champion
          </span>
          <span className="h-px w-8 bg-live/60 sm:w-16" />
        </div>

        <div className="champion-name flex flex-col items-center gap-3 sm:flex-row">
          <TeamLogo logoUrl={champion.logoUrl} abbrev={champion.abbrev} size={56} />
          <span className="font-display text-4xl font-bold uppercase leading-none tracking-tight text-foreground sm:text-5xl">
            {champion.teamName}
          </span>
        </div>

        <div className="flex items-center gap-3 text-sm sm:gap-6">
          <div className="flex flex-col items-center">
            <span className="font-display text-xl font-bold tabular-nums sm:text-2xl text-live">
              {formatPoints(champion.weekPoints)}
            </span>
            <span className="text-[10px] uppercase tracking-wide text-muted">Final Score</span>
          </div>
          <span className="h-8 w-px bg-divider" />
          <div className="flex flex-col items-center">
            <span className="font-display text-xl font-bold tabular-nums sm:text-2xl text-foreground">
              {formatPoints(champion.seasonPoints)}
            </span>
            <span className="text-[10px] uppercase tracking-wide text-muted">Season Points</span>
          </div>
          <span className="h-8 w-px bg-divider" />
          <div className="flex flex-col items-center">
            <span className="font-display text-xl font-bold tabular-nums sm:text-2xl text-foreground">
              {formatRecord(
                champion.regularSeasonRecord.wins,
                champion.regularSeasonRecord.losses,
                champion.regularSeasonRecord.ties,
              )}
              {champion.regularSeasonRecord.rank > 0 && (
                <span className="ml-1 text-base font-semibold text-muted sm:text-lg">
                  ({formatOrdinal(champion.regularSeasonRecord.rank)})
                </span>
              )}
            </span>
            <span className="text-[10px] uppercase tracking-wide text-muted">Reg. Season</span>
          </div>
        </div>
      </div>
    </div>
  );
}
