"use client";

import Image from "next/image";
import { useState } from "react";
import { formatPoints } from "@/lib/all-play/format";

interface BoxscorePlayerView {
  playerId: number;
  fullName: string;
  position: string;
  proTeam: string;
  points: number;
  projectedPoints: number | null;
  statLine: string;
  headshotUrl: string;
}

export type BoxscoreState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "loaded"; players: BoxscorePlayerView[] };

/**
 * Expand/collapse state for a team's current-week lineup. The boxscore is
 * re-fetched on every expand so live scores stay fresh.
 */
export function useTeamLineup(week: number, espnTeamId: number, enabled: boolean) {
  const [expanded, setExpanded] = useState(false);
  const [boxscore, setBoxscore] = useState<BoxscoreState>({ status: "idle" });

  async function toggle() {
    if (!enabled) return;

    const next = !expanded;
    setExpanded(next);
    if (!next) return;

    setBoxscore({ status: "loading" });
    try {
      const res = await fetch(`/api/boxscore?week=${week}&teamId=${espnTeamId}`);
      const data = await res.json();
      if (!res.ok || data.status !== "ok") {
        setBoxscore({ status: "error", message: data.message ?? "Failed to load lineup." });
        return;
      }
      const players = [...(data.players as BoxscorePlayerView[])].sort(
        (a, b) => b.points - a.points,
      );
      setBoxscore({ status: "loaded", players });
    } catch {
      setBoxscore({ status: "error", message: "Failed to load lineup." });
    }
  }

  return { expanded, toggle, boxscore };
}

export function TeamLineupPanel({ boxscore }: { boxscore: BoxscoreState }) {
  return (
    <div className="border-t border-divider px-4 py-3">
      {boxscore.status === "loading" && (
        <div className="flex animate-pulse flex-col gap-2">
          <div className="h-8 w-full rounded bg-divider" />
          <div className="h-8 w-full rounded bg-divider" />
        </div>
      )}
      {boxscore.status === "error" && (
        <p className="text-sm text-error" role="alert">
          {boxscore.message}
        </p>
      )}
      {boxscore.status === "loaded" && (
        <div className="flex flex-col gap-2">
          {boxscore.players.map((player) => (
            <div key={player.playerId} className="flex items-center gap-3">
              <Image
                src={player.headshotUrl}
                alt=""
                width={28}
                height={28}
                className="shrink-0 rounded-full bg-divider object-cover"
                unoptimized
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm text-foreground">{player.fullName}</div>
                <div className="text-xs text-muted">
                  {player.position} · {player.proTeam}
                </div>
                {player.statLine && (
                  <div className="font-mono text-[11px] leading-snug text-muted">
                    {player.statLine}
                  </div>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end">
                <span className="font-mono text-sm tabular-nums text-foreground">
                  {formatPoints(player.points)}
                </span>
                {player.projectedPoints !== null && (
                  <span className="font-mono text-[11px] tabular-nums text-muted">
                    proj {formatPoints(player.projectedPoints)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
