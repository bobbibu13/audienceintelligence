"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { Recommendation } from "@/types/db";

const priorityConfig = [
  { label: "P1", color: "text-red-300 bg-red-900/30 border-red-700/50" },
  { label: "P2", color: "text-orange-300 bg-orange-900/30 border-orange-700/50" },
  { label: "P3", color: "text-amber-300 bg-amber-900/30 border-amber-700/50" },
  { label: "P4", color: "text-blue-300 bg-blue-900/30 border-blue-700/50" },
  { label: "P5", color: "text-zinc-300 bg-zinc-800 border-zinc-700" },
];

export function RecommendationCard({ rec }: { rec: Recommendation }) {
  const { mutate } = useSWRConfig();
  const [dismissing, setDismissing] = useState(false);

  const cfg = priorityConfig[Math.min(rec.priority - 1, 4)];
  const linkedPainPoints = JSON.parse(rec.linked_pain_point_ids || "[]") as number[];

  const handleDismiss = async () => {
    setDismissing(true);
    await fetch(`/api/recommendations/${rec.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_dismissed: true }),
    });
    mutate("/api/recommendations");
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 hover:border-zinc-700 transition-colors">
      <div className="flex items-start gap-3">
        <span
          className={`text-xs px-2 py-1 rounded border font-bold shrink-0 mt-0.5 ${cfg.color}`}
        >
          {cfg.label}
        </span>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-zinc-100 mb-1.5">{rec.title}</h3>
          <p className="text-xs text-zinc-400 leading-relaxed">{rec.rationale}</p>

          {linkedPainPoints.length > 0 && (
            <div className="flex items-center gap-1.5 mt-3 flex-wrap">
              <span className="text-xs text-zinc-600">Addresses:</span>
              {linkedPainPoints.map((id) => (
                <Badge key={id} variant="muted" size="sm">PP{id}</Badge>
              ))}
            </div>
          )}
        </div>
        <Button
          size="sm"
          variant="ghost"
          loading={dismissing}
          onClick={handleDismiss}
          className="shrink-0 text-zinc-600"
        >
          ✕
        </Button>
      </div>
    </div>
  );
}
