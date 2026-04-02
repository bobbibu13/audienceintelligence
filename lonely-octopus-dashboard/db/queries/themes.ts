import db from "../index";
import type { Theme } from "@/types/db";

export const insertTheme = db.prepare<[string, string, string, number | null]>(`
  INSERT INTO themes (name, description, color, cluster_run_id)
  VALUES (?, ?, ?, ?)
`);

export const upsertCommentTheme = db.prepare<[number, number, number, number]>(`
  INSERT OR REPLACE INTO comment_themes (comment_id, theme_id, confidence, is_primary)
  VALUES (?, ?, ?, ?)
`);

export const updateThemeStats = db.prepare<[number]>(`
  UPDATE themes SET
    comment_count = (
      SELECT COUNT(*) FROM comment_themes
      WHERE theme_id = ? AND is_primary = 1
    ),
    updated_at = datetime('now')
  WHERE id = ?
`);

export const getAllThemes = (sourceIds?: number[]): Theme[] => {
  if (sourceIds && sourceIds.length > 0) {
    return db.prepare(`
      SELECT DISTINCT t.* FROM themes t
      INNER JOIN comment_themes ct ON ct.theme_id = t.id
      INNER JOIN comments c ON c.id = ct.comment_id
      WHERE c.source_id IN (${sourceIds.map(() => "?").join(",")})
      ORDER BY t.comment_count DESC
    `).all(...sourceIds) as Theme[];
  }
  return db.prepare(`
    SELECT * FROM themes ORDER BY comment_count DESC
  `).all() as Theme[];
};

export const getThemeById = (id: number): Theme | undefined => {
  return db.prepare("SELECT * FROM themes WHERE id = ?").get(id) as Theme | undefined;
};

export const deleteThemesByRunId = db.prepare<[number]>(`
  DELETE FROM themes WHERE cluster_run_id = ?
`);

export const clearAllThemes = () => {
  db.prepare("DELETE FROM comment_themes").run();
  db.prepare("DELETE FROM themes").run();
};

export const getThemeTrend = (themeId: number, days = 30): { date: string; count: number }[] => {
  return db.prepare(`
    SELECT DATE(c.ingested_at) as date, COUNT(*) as count
    FROM comments c
    INNER JOIN comment_themes ct ON ct.comment_id = c.id
    WHERE ct.theme_id = ? AND c.ingested_at >= datetime('now', ?)
    GROUP BY DATE(c.ingested_at)
    ORDER BY date ASC
  `).all(themeId, `-${days} days`) as { date: string; count: number }[];
};

export const getThemesWithTrend = (): (Theme & { prev_count: number })[] => {
  return db.prepare(`
    SELECT t.*,
      (SELECT COUNT(*) FROM comment_themes ct2
       INNER JOIN comments c2 ON c2.id = ct2.comment_id
       WHERE ct2.theme_id = t.id
         AND c2.ingested_at < datetime('now', '-7 days')
      ) as prev_count
    FROM themes t
    ORDER BY t.comment_count DESC
  `).all() as (Theme & { prev_count: number })[];
};
