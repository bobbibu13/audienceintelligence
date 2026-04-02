"use client";

import { formatDistanceToNow } from "date-fns";

/**
 * Renders a relative time string (e.g. "3 minutes ago").
 * suppressHydrationWarning prevents React from complaining about the
 * inevitable mismatch between server-render time and client-hydration time.
 */
export function RelativeTime({ date }: { date: string | Date }) {
  return (
    <span suppressHydrationWarning>
      {formatDistanceToNow(new Date(date), { addSuffix: true })}
    </span>
  );
}
