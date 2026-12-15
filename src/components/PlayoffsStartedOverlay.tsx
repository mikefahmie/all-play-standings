import Link from "next/link";
import { LAST_REGULAR_SEASON_WEEK, PLAYOFF_SPOTS } from "@/lib/all-play/league-calendar";

/**
 * Sits on top of the (greyed-out, inert) Week tab results for playoff
 * weeks. Not dismissible by design; the week selector above stays usable so
 * regular-season weeks remain browsable.
 */
export function PlayoffsStartedOverlay({ week }: { week: number }) {
  return (
    <div className="absolute inset-0 z-10 flex justify-center bg-linear-to-b from-background/70 via-background/40 to-background/80 px-2">
      <section
        role="region"
        aria-labelledby="playoffs-started-heading"
        className="sticky top-6 flex h-fit w-full max-w-md flex-col items-center gap-4 rounded border border-accent bg-[image:var(--gradient-surface)] px-6 py-8 text-center shadow-[var(--shadow-glow-accent)] sm:mt-6"
      >
        <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-accent">
          <span className="h-0.5 w-6 rounded bg-accent" aria-hidden="true" />
          Playoffs · Week {week}
          <span className="h-0.5 w-6 rounded bg-accent" aria-hidden="true" />
        </span>

        <h2
          id="playoffs-started-heading"
          className="font-display text-3xl font-bold uppercase leading-none tracking-tight text-foreground sm:text-4xl"
        >
          The Playoffs Have Started
        </h2>

        <p className="text-sm text-muted">
          The regular season wrapped after Week {LAST_REGULAR_SEASON_WEEK}. The top{" "}
          {PLAYOFF_SPOTS} teams by <span className="text-foreground">all-play record</span>{" "}
          are now playing elimination rounds decided by each week&apos;s score.
        </p>

        <Link
          href="/playoffs"
          className="inline-flex min-h-11 items-center justify-center rounded bg-accent px-6 text-sm font-bold uppercase tracking-wide text-accent-foreground transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          View the Playoffs →
        </Link>

        <p className="text-xs text-muted">
          Pick Weeks 1–{LAST_REGULAR_SEASON_WEEK} above to browse the regular season.
        </p>
      </section>
    </div>
  );
}
