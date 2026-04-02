import { NextResponse } from "next/server";
import { requireAuth, isAuthError } from "@/lib/auth/middleware";
import db from "@/db/index";
import { getRecentIngestionRuns } from "@/db/queries/sources";
import { getDailyCommentCounts } from "@/db/queries/comments";
import type { DashboardStats } from "@/types/api";

export async function GET() {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const totalComments = (db.prepare("SELECT COUNT(*) as count FROM comments").get() as { count: number }).count;

  const weekAgo = (db.prepare(`
    SELECT COUNT(*) as count FROM comments
    WHERE ingested_at >= datetime('now', '-7 days')
  `).get() as { count: number }).count;

  const prevWeek = (db.prepare(`
    SELECT COUNT(*) as count FROM comments
    WHERE ingested_at >= datetime('now', '-14 days')
      AND ingested_at < datetime('now', '-7 days')
  `).get() as { count: number }).count;

  const activeThemes = (db.prepare("SELECT COUNT(*) as count FROM themes").get() as { count: number }).count;
  const openPainPoints = (db.prepare("SELECT COUNT(*) as count FROM pain_points WHERE is_resolved = 0").get() as { count: number }).count;
  const avgSev = (db.prepare("SELECT AVG(avg_severity) as avg FROM themes WHERE avg_severity IS NOT NULL").get() as { avg: number | null }).avg;

  const recentRuns = getRecentIngestionRuns(5);
  const dailyCounts = getDailyCommentCounts(30);

  const sourceBreakdown = db.prepare(`
    SELECT c.source_id, s.label as source_label, s.type as source_type, COUNT(*) as count
    FROM comments c
    INNER JOIN sources s ON s.id = c.source_id
    GROUP BY c.source_id
  `).all() as { source_id: number; source_label: string; source_type: string; count: number }[];

  const stats: DashboardStats = {
    totalComments,
    commentsDelta: weekAgo - prevWeek,
    activeThemes,
    openPainPoints,
    avgSeverity: avgSev ? Math.round(avgSev * 10) / 10 : 0,
    recentRuns,
    dailyCounts,
    sourceBreakdown,
  };

  return NextResponse.json(stats);
}
