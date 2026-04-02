import { NextRequest, NextResponse } from "next/server";
import { requireAuth, isAuthError } from "@/lib/auth/middleware";
import { getAllCommentsForClustering } from "@/db/queries/comments";
import { insertTheme, upsertCommentTheme, clearAllThemes } from "@/db/queries/themes";
import { upsertPainPoint } from "@/db/queries/painPoints";
import { startClusterRun, finishClusterRun } from "@/db/queries/clusterRuns";
import { runClusteringPipeline } from "@/lib/claude/themeClustering";
import { extractPainPoints } from "@/lib/claude/painPointExtraction";
import { getCommentsByTheme } from "@/db/queries/comments";
import db from "@/db/index";
import { AI_MODEL } from "@/lib/ai/client";

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const body = await request.json().catch(() => ({}));
  const { sourceIds } = body as { sourceIds?: number[] };

  const runId = startClusterRun(sourceIds);

  try {
    // Fetch comments for clustering
    const comments = getAllCommentsForClustering(sourceIds, 2000);

    if (comments.length < 5) {
      finishClusterRun(runId, "error", { error: "Not enough comments to cluster (minimum 5)" });
      return NextResponse.json({ error: "Not enough comments to cluster (minimum 5)" }, { status: 400 });
    }

    // Run the AI clustering pipeline
    const { masterThemes, commentThemeMap } = await runClusteringPipeline(comments, 150);

    if (masterThemes.length === 0) {
      finishClusterRun(runId, "error", { error: "AI clustering returned no themes" });
      return NextResponse.json({ error: "Clustering failed to produce themes" }, { status: 500 });
    }

    // Persist results in a transaction
    db.transaction(() => {
      // Clear previous themes
      clearAllThemes();

      // Insert new themes and build name → id map
      const themeNameToId = new Map<string, number>();
      for (const master of masterThemes) {
        const result = insertTheme.run(master.name, master.description, master.color, runId);
        const themeId = result.lastInsertRowid as number;
        themeNameToId.set(master.name, themeId);
      }

      // Assign comments to themes
      for (const [commentId, themeName] of commentThemeMap) {
        const themeId = themeNameToId.get(themeName);
        if (themeId) {
          upsertCommentTheme.run(commentId, themeId, 1.0, 1);
        }
      }

      // Update comment counts
      for (const [, themeId] of themeNameToId) {
        db.prepare(`
          UPDATE themes SET comment_count = (
            SELECT COUNT(*) FROM comment_themes WHERE theme_id = ? AND is_primary = 1
          ) WHERE id = ?
        `).run(themeId, themeId);
      }
    })();

    // Extract pain points per theme (after transaction)
    const savedThemes = db.prepare("SELECT * FROM themes WHERE cluster_run_id = ?").all(runId) as { id: number; name: string; source_ids?: string }[];

    for (const theme of savedThemes) {
      const themeComments = getCommentsByTheme(theme.id, 40, 0);
      if (themeComments.length === 0) continue;

      const extracted = await extractPainPoints(
        theme.name,
        themeComments.map((c) => ({ body: c.body, id: c.id }))
      );

      for (const pp of extracted) {
        const sourceIds = [...new Set(themeComments.map((c) => c.source_id))];
        const exampleIds = themeComments.slice(0, 3).map((c) => c.id);

        upsertPainPoint({
          theme_id: theme.id,
          title: pp.title,
          description: pp.description,
          category: pp.category,
          severity: pp.severity,
          frequency: Math.round((pp.frequency / 100) * themeComments.length),
          last_seen_at: new Date().toISOString(),
          is_resolved: 0,
          source_ids: JSON.stringify(sourceIds),
          example_comment_ids: JSON.stringify(exampleIds),
        });
      }

      // Update avg_severity for the theme
      db.prepare(`
        UPDATE themes SET avg_severity = (
          SELECT AVG(severity) FROM pain_points WHERE theme_id = ?
        ) WHERE id = ?
      `).run(theme.id, theme.id);
    }

    finishClusterRun(runId, "success", {
      commentsProcessed: comments.length,
      themesGenerated: masterThemes.length,
      modelUsed: AI_MODEL,
    });

    return NextResponse.json({
      runId,
      status: "success",
      themesGenerated: masterThemes.length,
      commentsProcessed: comments.length,
    });
  } catch (e) {
    const error = (e as Error).message;
    console.error("Clustering error:", e);
    finishClusterRun(runId, "error", { error });
    return NextResponse.json({ error }, { status: 500 });
  }
}
