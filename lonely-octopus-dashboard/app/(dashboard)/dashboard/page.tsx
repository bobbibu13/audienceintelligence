import { MetricCard, MetricsRow } from "@/components/dashboard/MetricCard";
import { TrendOverviewChart } from "@/components/dashboard/TrendOverviewChart";
import { SourceBreakdownChart } from "@/components/dashboard/SourceBreakdownChart";
import { RecentActivityFeed } from "@/components/dashboard/RecentActivityFeed";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import db from "@/db/index";
import { getRecentIngestionRuns } from "@/db/queries/sources";
import { getDailyCommentCounts } from "@/db/queries/comments";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  const totalComments = (db.prepare("SELECT COUNT(*) as count FROM comments").get() as { count: number }).count;
  const weekAgo = (db.prepare("SELECT COUNT(*) as count FROM comments WHERE ingested_at >= datetime('now', '-7 days')").get() as { count: number }).count;
  const prevWeek = (db.prepare("SELECT COUNT(*) as count FROM comments WHERE ingested_at >= datetime('now', '-14 days') AND ingested_at < datetime('now', '-7 days')").get() as { count: number }).count;
  const activeThemes = (db.prepare("SELECT COUNT(*) as count FROM themes").get() as { count: number }).count;
  const openPainPoints = (db.prepare("SELECT COUNT(*) as count FROM pain_points WHERE is_resolved = 0").get() as { count: number }).count;
  const avgSevRow = db.prepare("SELECT AVG(avg_severity) as avg FROM themes WHERE avg_severity IS NOT NULL").get() as { avg: number | null };

  const recentRuns = getRecentIngestionRuns(5);
  const dailyCounts = getDailyCommentCounts(30);

  const sourceBreakdown = db.prepare(`
    SELECT c.source_id, s.label as source_label, s.type as source_type, COUNT(*) as count
    FROM comments c INNER JOIN sources s ON s.id = c.source_id GROUP BY c.source_id
  `).all() as { source_id: number; source_label: string; source_type: string; count: number }[];

  const topThemes = db.prepare(
    "SELECT id, name, color, comment_count, avg_severity FROM themes ORDER BY comment_count DESC LIMIT 5"
  ).all() as { id: number; name: string; color: string; comment_count: number; avg_severity: number | null }[];

  return (
    <div className="space-y-5 max-w-6xl">
      <div>
        <h1 className="text-lg font-bold text-zinc-100">Overview</h1>
        <p className="text-sm text-zinc-500 mt-0.5">Today&apos;s snapshot of audience sentiment</p>
      </div>

      {/* KPIs */}
      <MetricsRow>
        <MetricCard label="Total Comments" value={totalComments.toLocaleString()} delta={weekAgo - prevWeek} icon="💬" />
        <MetricCard label="Active Themes" value={activeThemes} icon="◈" />
        <MetricCard label="Open Pain Points" value={openPainPoints} icon="◎" />
        <MetricCard label="Avg Severity" value={avgSevRow.avg ? avgSevRow.avg.toFixed(1) : "—"} suffix="/5" icon="⚡" />
      </MetricsRow>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <h2 className="text-sm font-medium text-zinc-300">Comment Volume — Last 30 Days</h2>
          </CardHeader>
          <CardContent>
            <TrendOverviewChart data={dailyCounts} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-sm font-medium text-zinc-300">By Source</h2>
          </CardHeader>
          <CardContent>
            <SourceBreakdownChart data={sourceBreakdown} />
          </CardContent>
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top themes */}
        <Card>
          <CardHeader>
            <h2 className="text-sm font-medium text-zinc-300">Top Themes</h2>
          </CardHeader>
          <CardContent className="p-0">
            {topThemes.length === 0 ? (
              <p className="text-zinc-600 text-sm p-4 text-center">No themes yet — run AI clustering</p>
            ) : (
              <div>
                {topThemes.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center gap-3 px-4 py-2.5 border-b border-zinc-800/50 last:border-0"
                  >
                    <div className="w-2 h-2 rounded-full shrink-0" style={{ background: t.color }} />
                    <p className="flex-1 text-sm text-zinc-300 truncate">{t.name}</p>
                    <span className="text-xs text-zinc-500 tabular-nums">{t.comment_count}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card>
          <CardHeader>
            <h2 className="text-sm font-medium text-zinc-300">Recent Ingestion Runs</h2>
          </CardHeader>
          <CardContent>
            <RecentActivityFeed runs={recentRuns} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
