import { notFound } from "next/navigation";
import Link from "next/link";
import { getThemeById, getThemeTrend } from "@/db/queries/themes";
import { getCommentsByTheme } from "@/db/queries/comments";
import { getPainPoints } from "@/db/queries/painPoints";
import { SeverityBadge } from "@/components/pain-points/SeverityBadge";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { TrendOverviewChart } from "@/components/dashboard/TrendOverviewChart";
import { RelativeTime } from "@/components/ui/RelativeTime";

export const dynamic = "force-dynamic";

export default async function ThemeDetailPage({
  params,
}: {
  params: Promise<{ themeId: string }>;
}) {
  const { themeId } = await params;
  const id = parseInt(themeId);
  if (isNaN(id)) notFound();

  const theme = getThemeById(id);
  if (!theme) notFound();

  const comments = getCommentsByTheme(id, 30, 0);
  const { painPoints } = getPainPoints({ themeId: id });
  const trend = getThemeTrend(id, 30);

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm">
        <Link href="/themes" className="text-zinc-500 hover:text-zinc-300 transition-colors">
          Themes
        </Link>
        <span className="text-zinc-700">/</span>
        <span className="text-zinc-300">{theme.name}</span>
      </div>

      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="w-1 self-stretch rounded-full shrink-0" style={{ background: theme.color }} />
        <div className="flex-1">
          <h1 className="text-lg font-bold text-zinc-100">{theme.name}</h1>
          {theme.description && <p className="text-sm text-zinc-400 mt-1">{theme.description}</p>}
          <div className="flex items-center gap-3 mt-2">
            <span className="text-xs text-zinc-500">{theme.comment_count} comments</span>
            {theme.avg_severity && <SeverityBadge severity={Math.round(theme.avg_severity)} />}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Trend chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <h2 className="text-sm font-medium text-zinc-300">Comment Volume — 30 Days</h2>
          </CardHeader>
          <CardContent>
            <TrendOverviewChart data={trend} />
          </CardContent>
        </Card>

        {/* Pain points */}
        <Card>
          <CardHeader>
            <h2 className="text-sm font-medium text-zinc-300">Pain Points ({painPoints.length})</h2>
          </CardHeader>
          <CardContent className="p-0">
            {painPoints.length === 0 ? (
              <p className="text-zinc-600 text-xs p-4 text-center">No pain points extracted</p>
            ) : (
              painPoints.map((pp) => (
                <div key={pp.id} className="px-4 py-2.5 border-b border-zinc-800/50 last:border-0">
                  <div className="flex items-start gap-2">
                    <SeverityBadge severity={pp.severity} showLabel={false} size="sm" />
                    <p className="text-xs text-zinc-300 leading-snug">{pp.title}</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Comments */}
      <Card>
        <CardHeader>
          <h2 className="text-sm font-medium text-zinc-300">
            Representative Comments ({Math.min(comments.length, 30)} of {theme.comment_count})
          </h2>
        </CardHeader>
        <CardContent className="p-0">
          {comments.length === 0 ? (
            <p className="text-zinc-600 text-sm p-4 text-center">No comments assigned to this theme</p>
          ) : (
            <div>
              {comments.map((c) => (
                <div
                  key={c.id}
                  className="px-4 py-3 border-b border-zinc-800/50 last:border-0 hover:bg-zinc-900/50 transition-colors"
                >
                  <p className="text-sm text-zinc-300 leading-relaxed">{c.body}</p>
                  <div className="flex items-center gap-3 mt-1.5">
                    {c.author && <span className="text-xs text-zinc-600">{c.author}</span>}
                    {c.published_at && (
                      <span className="text-xs text-zinc-700">
                        <RelativeTime date={c.published_at} />
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
