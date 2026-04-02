import db from "../index";
import type { ClusterRun } from "@/types/db";

export const startClusterRun = (sourceFilter?: number[]): number => {
  const result = db.prepare(`
    INSERT INTO cluster_runs (source_filter)
    VALUES (?)
  `).run(sourceFilter ? JSON.stringify(sourceFilter) : null);
  return result.lastInsertRowid as number;
};

export const finishClusterRun = (
  id: number,
  status: "success" | "error",
  opts: { commentsProcessed?: number; themesGenerated?: number; modelUsed?: string; error?: string }
) => {
  db.prepare(`
    UPDATE cluster_runs SET
      finished_at = datetime('now'),
      status = ?,
      comments_processed = ?,
      themes_generated = ?,
      model_used = ?,
      error_message = ?
    WHERE id = ?
  `).run(
    status,
    opts.commentsProcessed ?? 0,
    opts.themesGenerated ?? 0,
    opts.modelUsed ?? null,
    opts.error ?? null,
    id
  );
};

export const getLatestClusterRun = (): ClusterRun | undefined => {
  return db.prepare(`
    SELECT * FROM cluster_runs ORDER BY started_at DESC LIMIT 1
  `).get() as ClusterRun | undefined;
};

export const getRecommendations = (includeDismissed = false) => {
  const where = includeDismissed ? "" : "WHERE is_dismissed = 0";
  return db.prepare(`
    SELECT * FROM recommendations ${where} ORDER BY priority ASC, generated_at DESC
  `).all();
};

export const insertRecommendation = (rec: {
  title: string;
  rationale: string;
  priority: number;
  linkedThemeIds: number[];
  linkedPainPointIds: number[];
  clusterRunId?: number;
}) => {
  return db.prepare(`
    INSERT INTO recommendations (title, rationale, priority, linked_theme_ids, linked_pain_point_ids, cluster_run_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    rec.title,
    rec.rationale,
    rec.priority,
    JSON.stringify(rec.linkedThemeIds),
    JSON.stringify(rec.linkedPainPointIds),
    rec.clusterRunId ?? null
  );
};

export const dismissRecommendation = db.prepare<[number]>(
  "UPDATE recommendations SET is_dismissed = 1 WHERE id = ?"
);

export const clearRecommendations = () => {
  db.prepare("DELETE FROM recommendations").run();
};
