import { NextRequest, NextResponse } from "next/server";
import { requireAuth, isAuthError } from "@/lib/auth/middleware";
import { getThemeTrend, getAllThemes } from "@/db/queries/themes";
import { getDailyCommentCounts } from "@/db/queries/comments";

export async function GET(request: NextRequest) {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const { searchParams } = new URL(request.url);
  const themeIdsParam = searchParams.get("themeIds");
  const days = parseInt(searchParams.get("days") || "30");

  if (themeIdsParam) {
    const themeIds = themeIdsParam.split(",").map(Number).filter(Boolean);
    const allThemes = getAllThemes();
    const relevantThemes = allThemes.filter((t) => themeIds.includes(t.id));

    const series = await Promise.all(
      relevantThemes.map(async (theme) => {
        const points = getThemeTrend(theme.id, days);
        return points.map((p) => ({
          ...p,
          theme_id: theme.id,
          theme_name: theme.name,
        }));
      })
    );

    return NextResponse.json({
      series: series.flat(),
      themes: relevantThemes.map((t) => ({ id: t.id, name: t.name, color: t.color })),
    });
  }

  // Default: overall daily counts
  const series = getDailyCommentCounts(days);
  return NextResponse.json({ series });
}
