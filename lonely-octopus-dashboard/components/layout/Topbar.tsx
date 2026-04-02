"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useSourceFilter } from "@/context/SourceFilterContext";
import type { Source } from "@/types/db";

interface TopbarProps {
  sources: Source[];
  lastRefreshed?: string | null;
}

export function Topbar({ sources, lastRefreshed }: TopbarProps) {
  const { selectedSourceIds, toggleSource, clearFilter } = useSourceFilter();
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await fetch("/api/refresh", { method: "POST" });
      router.refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const sourceTypeIcon = (type: string) => {
    if (type === "youtube") return "▶";
    if (type === "linkedin") return "in";
    return "↑";
  };

  return (
    <header className="h-12 bg-zinc-950 border-b border-zinc-800 flex items-center px-4 gap-4 sticky top-0 z-10">
      {/* Source filter */}
      <div className="flex items-center gap-2 flex-1">
        <span className="text-xs text-zinc-500 shrink-0">Filter:</span>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={clearFilter}
            className={`text-xs px-2 py-1 rounded transition-colors ${
              selectedSourceIds.length === 0
                ? "bg-zinc-700 text-zinc-200"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            All sources
          </button>
          {sources.map((s) => (
            <button
              key={s.id}
              onClick={() => toggleSource(s.id)}
              className={`text-xs px-2 py-1 rounded transition-colors flex items-center gap-1 ${
                selectedSourceIds.includes(s.id)
                  ? "bg-zinc-700 text-zinc-200"
                  : "text-zinc-600 hover:text-zinc-400"
              }`}
            >
              <span>{sourceTypeIcon(s.type)}</span>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-3 shrink-0">
        {lastRefreshed && (
          <span className="text-[11px] text-zinc-600" suppressHydrationWarning>
            Refreshed {new Date(lastRefreshed).toLocaleTimeString()}
          </span>
        )}
        <Button size="sm" variant="secondary" onClick={handleRefresh} loading={refreshing}>
          {!refreshing && <span>↻</span>}
          Refresh
        </Button>
      </div>
    </header>
  );
}
