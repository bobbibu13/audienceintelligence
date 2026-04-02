import { getAllThemes } from "@/db/queries/themes";
import { getLatestClusterRun } from "@/db/queries/clusterRuns";
import { ThemeClusterGrid } from "@/components/themes/ThemeCard";
import { ClusterTriggerButton } from "@/components/themes/ClusterTriggerButton";
import { Badge } from "@/components/ui/Badge";
import { RelativeTime } from "@/components/ui/RelativeTime";

export const dynamic = "force-dynamic";

export default function ThemesPage() {
  const themes = getAllThemes();
  const lastRun = getLatestClusterRun();

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-zinc-100">Themes</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            {themes.length} clusters · AI-generated from your comment data
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {lastRun && (
            <p className="text-xs text-zinc-600">
              Last run:{" "}
              <Badge variant={lastRun.status === "success" ? "success" : lastRun.status === "error" ? "danger" : "info"} size="sm">
                {lastRun.status}
              </Badge>{" "}
              <RelativeTime date={lastRun.started_at} />
            </p>
          )}
          <ClusterTriggerButton />
        </div>
      </div>

      <ThemeClusterGrid themes={themes} />
    </div>
  );
}
