import db from "../index";
import type { PainPoint } from "@/types/db";

export const upsertPainPoint = (pp: Omit<PainPoint, "id" | "first_seen_at">): number => {
  // Check for existing by title similarity (exact match on title)
  const existing = db.prepare(
    "SELECT id, frequency FROM pain_points WHERE title = ? AND theme_id IS ?"
  ).get(pp.title, pp.theme_id ?? null) as { id: number; frequency: number } | undefined;

  if (existing) {
    db.prepare(`
      UPDATE pain_points SET
        frequency = frequency + ?,
        last_seen_at = datetime('now'),
        severity = MAX(severity, ?),
        is_resolved = 0
      WHERE id = ?
    `).run(pp.frequency, pp.severity, existing.id);
    return existing.id;
  }

  const result = db.prepare(`
    INSERT INTO pain_points (theme_id, title, description, category, severity, frequency, source_ids, example_comment_ids)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    pp.theme_id ?? null,
    pp.title,
    pp.description,
    pp.category,
    pp.severity,
    pp.frequency,
    JSON.stringify(pp.source_ids),
    JSON.stringify(pp.example_comment_ids)
  );
  return result.lastInsertRowid as number;
};

export const getPainPoints = (opts: {
  severity?: number;
  category?: string;
  themeId?: number;
  sourceIds?: number[];
  resolved?: boolean;
  page?: number;
  limit?: number;
}): { painPoints: PainPoint[]; total: number } => {
  const { severity, category, themeId, sourceIds, resolved, page = 1, limit = 50 } = opts;
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (severity !== undefined) {
    conditions.push("severity = ?");
    params.push(severity);
  }
  if (category) {
    conditions.push("category = ?");
    params.push(category);
  }
  if (themeId) {
    conditions.push("theme_id = ?");
    params.push(themeId);
  }
  if (resolved !== undefined) {
    conditions.push("is_resolved = ?");
    params.push(resolved ? 1 : 0);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const total = (db.prepare(`SELECT COUNT(*) as total FROM pain_points ${where}`).get(...params) as { total: number }).total;
  const painPoints = db.prepare(`
    SELECT * FROM pain_points ${where}
    ORDER BY severity DESC, frequency DESC, last_seen_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset) as PainPoint[];

  return { painPoints, total };
};

export const getPainPointById = (id: number): PainPoint | undefined => {
  return db.prepare("SELECT * FROM pain_points WHERE id = ?").get(id) as PainPoint | undefined;
};

export const updatePainPoint = db.prepare<[number, number, number]>(`
  UPDATE pain_points SET is_resolved = ?, severity = ? WHERE id = ?
`);

export const getTopPainPoints = (limit = 10): PainPoint[] => {
  return db.prepare(`
    SELECT * FROM pain_points
    WHERE is_resolved = 0
    ORDER BY (severity * frequency) DESC, last_seen_at DESC
    LIMIT ?
  `).all(limit) as PainPoint[];
};

export const getPainPointStats = (): { total: number; open: number; critical: number } => {
  return db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN is_resolved = 0 THEN 1 ELSE 0 END) as open,
      SUM(CASE WHEN severity >= 4 AND is_resolved = 0 THEN 1 ELSE 0 END) as critical
    FROM pain_points
  `).get() as { total: number; open: number; critical: number };
};

export const getSeverityDistribution = (): { severity: number; count: number }[] => {
  return db.prepare(`
    SELECT severity, COUNT(*) as count
    FROM pain_points
    WHERE is_resolved = 0
    GROUP BY severity
    ORDER BY severity
  `).all() as { severity: number; count: number }[];
};
