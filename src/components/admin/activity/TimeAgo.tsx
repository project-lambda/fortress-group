"use client";
import { useSyncExternalStore } from "react";
import { formatDhaka, relativeTime } from "./time";

// A clock that ticks every 30 s. The server snapshot is 0, so the server (and the hydrating client) render the
// absolute Dhaka time; once mounted the relative wording takes over and keeps itself current.
const TICK_MS = 30_000;
const clock = {
  subscribe(cb: () => void) {
    const id = setInterval(cb, TICK_MS);
    return () => clearInterval(id);
  },
  get: () => Math.floor(Date.now() / TICK_MS) * TICK_MS,
  getServer: () => 0,
};

/** Milliseconds now, rounded to 30 s and updated on that cadence; 0 during server rendering and hydration. */
export function useNow(): number {
  return useSyncExternalStore(clock.subscribe, clock.get, clock.getServer);
}

/** Relative time ("4 min ago") with the absolute Dhaka time as a tooltip, or shown next to it with `absolute`. */
export default function TimeAgo({ iso, absolute, className }: { iso: string; absolute?: boolean; className?: string }) {
  const now = useNow();
  if (!iso) return <span className={className}>—</span>;
  const abs = formatDhaka(iso);
  return (
    <time dateTime={iso} title={abs} className={className}>
      {now ? relativeTime(iso, now) : abs}
      {absolute && now ? <span className="ml-1.5 text-muted">· {abs}</span> : null}
    </time>
  );
}
