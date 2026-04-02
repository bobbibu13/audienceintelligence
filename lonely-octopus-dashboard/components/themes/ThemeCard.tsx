"use client";

import { useRouter } from "next/navigation";
import { SeverityBadge } from "@/components/pain-points/SeverityBadge";
import type { Theme } from "@/types/db";

export function ThemeCard({ theme }: { theme: Theme }) {
  const router = useRouter();

  return (
    <div
      onClick={() => router.push(`/themes/${theme.id}`)}
      className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden cursor-pointer hover:border-zinc-600 transition-colors group"
      style={{ borderLeft: `3px solid ${theme.color}` }}
    >
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="text-sm font-semibold text-zinc-100 group-hover:text-white transition-colors leading-snug">
            {theme.name}
          </h3>
          <span className="text-xs text-zinc-500 shrink-0 tabular-nums bg-zinc-800 px-1.5 py-0.5 rounded">
            {theme.comment_count}
          </span>
        </div>
        {theme.description && (
          <p className="text-xs text-zinc-500 line-clamp-2 mb-3">{theme.description}</p>
        )}
        <div className="flex items-center justify-between">
          {theme.avg_severity ? (
            <SeverityBadge severity={Math.round(theme.avg_severity)} showLabel={false} size="sm" />
          ) : (
            <span className="text-xs text-zinc-600">No severity</span>
          )}
          <span className="text-xs text-zinc-600 group-hover:text-zinc-400 transition-colors">
            View →
          </span>
        </div>
      </div>
    </div>
  );
}

export function ThemeClusterGrid({ themes }: { themes: Theme[] }) {
  if (themes.length === 0) {
    return (
      <div className="text-center py-16 text-zinc-600">
        <p className="text-4xl mb-3">◈</p>
        <p className="text-sm font-medium text-zinc-400">No themes yet</p>
        <p className="text-xs mt-1">Run AI clustering to generate themes from your comments</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {themes.map((theme) => (
        <ThemeCard key={theme.id} theme={theme} />
      ))}
    </div>
  );
}
