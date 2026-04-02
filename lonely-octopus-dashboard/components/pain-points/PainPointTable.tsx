"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import { SeverityBadge } from "./SeverityBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { RelativeTime } from "@/components/ui/RelativeTime";
import type { PainPoint } from "@/types/db";

const categoryLabel: Record<string, { label: string; variant: "danger" | "info" | "warning" }> = {
  pain_point: { label: "Pain Point", variant: "danger" },
  feature_request: { label: "Feature Request", variant: "info" },
  competitor_frustration: { label: "Competitor", variant: "warning" },
};

interface PainPointTableProps {
  painPoints: PainPoint[];
}

export function PainPointTable({ painPoints }: PainPointTableProps) {
  const { mutate } = useSWRConfig();
  const [resolving, setResolving] = useState<number | null>(null);

  const handleResolve = async (id: number) => {
    setResolving(id);
    await fetch(`/api/pain-points/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_resolved: true }),
    });
    mutate((key) => typeof key === "string" && key.startsWith("/api/pain-points"));
    setResolving(null);
  };

  if (painPoints.length === 0) {
    return (
      <div className="text-center py-12 text-zinc-600">
        <p className="text-sm">No pain points found</p>
        <p className="text-xs mt-1">Run AI clustering to extract pain points from comments</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-zinc-800">
            <th className="text-left py-2 px-3 text-xs text-zinc-500 font-medium uppercase tracking-wide w-20">Severity</th>
            <th className="text-left py-2 px-3 text-xs text-zinc-500 font-medium uppercase tracking-wide">Title</th>
            <th className="text-left py-2 px-3 text-xs text-zinc-500 font-medium uppercase tracking-wide w-28">Category</th>
            <th className="text-left py-2 px-3 text-xs text-zinc-500 font-medium uppercase tracking-wide w-20">Freq</th>
            <th className="text-left py-2 px-3 text-xs text-zinc-500 font-medium uppercase tracking-wide w-28">Last Seen</th>
            <th className="py-2 px-3 w-24"></th>
          </tr>
        </thead>
        <tbody>
          {painPoints.map((pp) => {
            const cat = categoryLabel[pp.category] || categoryLabel.pain_point;
            return (
              <tr key={pp.id} className="border-b border-zinc-800/50 hover:bg-zinc-900/50">
                <td className="py-2.5 px-3">
                  <SeverityBadge severity={pp.severity} showLabel={false} />
                </td>
                <td className="py-2.5 px-3">
                  <p className="text-zinc-200 font-medium">{pp.title}</p>
                  <p className="text-zinc-500 text-xs mt-0.5 line-clamp-1">{pp.description}</p>
                </td>
                <td className="py-2.5 px-3">
                  <Badge variant={cat.variant} size="sm">{cat.label}</Badge>
                </td>
                <td className="py-2.5 px-3 text-zinc-400 tabular-nums">{pp.frequency}</td>
                <td className="py-2.5 px-3 text-zinc-500 text-xs">
                  <RelativeTime date={pp.last_seen_at} />
                </td>
                <td className="py-2.5 px-3 text-right">
                  {!pp.is_resolved && (
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={resolving === pp.id}
                      onClick={() => handleResolve(pp.id)}
                    >
                      Resolve
                    </Button>
                  )}
                  {pp.is_resolved && <Badge variant="success" size="sm">Resolved</Badge>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
