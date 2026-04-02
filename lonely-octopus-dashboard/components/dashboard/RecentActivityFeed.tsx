import { Badge } from "@/components/ui/Badge";
import { RelativeTime } from "@/components/ui/RelativeTime";
import type { IngestionRun } from "@/types/db";

interface RunWithSource extends IngestionRun {
  source_label: string;
  source_type: string;
}

const typeIcon: Record<string, string> = { youtube: "▶", linkedin: "in", csv: "↑" };

export function RecentActivityFeed({ runs }: { runs: RunWithSource[] }) {
  if (runs.length === 0) {
    return <p className="text-zinc-600 text-sm py-4 text-center">No ingestion runs yet</p>;
  }

  return (
    <div className="space-y-2">
      {runs.map((run) => (
        <div key={run.id} className="flex items-center gap-3 py-2 border-b border-zinc-800/50 last:border-0">
          <div className="w-6 h-6 rounded bg-zinc-800 flex items-center justify-center text-xs text-zinc-400 shrink-0">
            {typeIcon[run.source_type] || "?"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-zinc-300 truncate">{run.source_label}</p>
            <p className="text-xs text-zinc-600">
              <RelativeTime date={run.started_at} />
              {run.comments_added > 0 && ` · +${run.comments_added} comments`}
            </p>
          </div>
          <Badge
            variant={run.status === "success" ? "success" : run.status === "error" ? "danger" : "info"}
            size="sm"
          >
            {run.status}
          </Badge>
        </div>
      ))}
    </div>
  );
}
