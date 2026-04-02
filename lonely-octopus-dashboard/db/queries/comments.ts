import db from "../index";
import type { Comment } from "@/types/db";

export const insertComment = db.prepare<[number, string | null, string | null, string, string | null, string]>(`
  INSERT OR IGNORE INTO comments (source_id, external_id, author, body, published_at, metadata)
  VALUES (?, ?, ?, ?, ?, ?)
`);

export const getComments = (opts: {
  sourceIds?: number[];
  themeId?: number;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}): { comments: Comment[]; total: number } => {
  const { sourceIds, themeId, dateFrom, dateTo, page = 1, limit = 50 } = opts;
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (sourceIds && sourceIds.length > 0) {
    conditions.push(`c.source_id IN (${sourceIds.map(() => "?").join(",")})`);
    params.push(...sourceIds);
  }
  if (themeId) {
    conditions.push("ct.theme_id = ?");
    params.push(themeId);
  }
  if (dateFrom) {
    conditions.push("c.published_at >= ?");
    params.push(dateFrom);
  }
  if (dateTo) {
    conditions.push("c.published_at <= ?");
    params.push(dateTo);
  }

  const join = themeId ? "INNER JOIN comment_themes ct ON ct.comment_id = c.id" : "";
  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const countQuery = `SELECT COUNT(DISTINCT c.id) as total FROM comments c ${join} ${where}`;
  const dataQuery = `
    SELECT DISTINCT c.* FROM comments c ${join} ${where}
    ORDER BY c.published_at DESC
    LIMIT ? OFFSET ?
  `;

  const total = (db.prepare(countQuery).get(...params) as { total: number }).total;
  const comments = db.prepare(dataQuery).all(...params, limit, offset) as Comment[];

  return { comments, total };
};

export const getUnclusteredComments = (limit = 2000): Comment[] => {
  return db.prepare(`
    SELECT c.* FROM comments c
    LEFT JOIN comment_themes ct ON ct.comment_id = c.id
    WHERE ct.comment_id IS NULL
    ORDER BY c.ingested_at DESC
    LIMIT ?
  `).all(limit) as Comment[];
};

export const getAllCommentsForClustering = (sourceIds?: number[], limit = 2000): Comment[] => {
  if (sourceIds && sourceIds.length > 0) {
    return db.prepare(`
      SELECT * FROM comments
      WHERE source_id IN (${sourceIds.map(() => "?").join(",")})
      ORDER BY published_at DESC
      LIMIT ?
    `).all(...sourceIds, limit) as Comment[];
  }
  return db.prepare(`
    SELECT * FROM comments ORDER BY published_at DESC LIMIT ?
  `).all(limit) as Comment[];
};

export const getCommentsByTheme = (themeId: number, limit = 50, offset = 0): Comment[] => {
  return db.prepare(`
    SELECT c.* FROM comments c
    INNER JOIN comment_themes ct ON ct.comment_id = c.id
    WHERE ct.theme_id = ? AND ct.is_primary = 1
    ORDER BY c.published_at DESC
    LIMIT ? OFFSET ?
  `).all(themeId, limit, offset) as Comment[];
};

export const getCommentCountBySource = (): { source_id: number; count: number }[] => {
  return db.prepare(`
    SELECT source_id, COUNT(*) as count FROM comments GROUP BY source_id
  `).all() as { source_id: number; count: number }[];
};

export const getDailyCommentCounts = (days = 30): { date: string; count: number }[] => {
  return db.prepare(`
    SELECT DATE(ingested_at) as date, COUNT(*) as count
    FROM comments
    WHERE ingested_at >= datetime('now', ?)
    GROUP BY DATE(ingested_at)
    ORDER BY date ASC
  `).all(`-${days} days`) as { date: string; count: number }[];
};
