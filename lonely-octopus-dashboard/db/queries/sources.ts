import db from "../index";
import type { Source, IngestionRun } from "@/types/db";

export const getAllSources = (): Source[] => {
  return db.prepare("SELECT * FROM sources ORDER BY created_at DESC").all() as Source[];
};

export const getSourceById = (id: number): Source | undefined => {
  return db.prepare("SELECT * FROM sources WHERE id = ?").get(id) as Source | undefined;
};

export const insertSource = (source: Omit<Source, "id" | "created_at" | "status" | "last_synced_at" | "last_error" | "config"> & { config: Record<string, unknown> }): number => {
  const result = db.prepare(`
    INSERT INTO sources (type, label, external_id, config)
    VALUES (?, ?, ?, ?)
  `).run(source.type, source.label, source.external_id ?? null, JSON.stringify(source.config));
  return result.lastInsertRowid as number;
};

export const deleteSource = db.prepare<[number]>("DELETE FROM sources WHERE id = ?");

export const updateSourceStatus = db.prepare<[string, string | null, string | null, number]>(`
  UPDATE sources SET status = ?, last_synced_at = ?, last_error = ? WHERE id = ?
`);

export const startIngestionRun = (sourceId: number): number => {
  db.prepare("UPDATE sources SET status = 'running' WHERE id = ?").run(sourceId);
  const result = db.prepare(
    "INSERT INTO ingestion_runs (source_id) VALUES (?)"
  ).run(sourceId);
  return result.lastInsertRowid as number;
};

export const finishIngestionRun = (
  runId: number,
  sourceId: number,
  status: "success" | "error",
  commentsAdded: number,
  error?: string
) => {
  db.prepare(`
    UPDATE ingestion_runs
    SET finished_at = datetime('now'), status = ?, comments_added = ?, error_message = ?
    WHERE id = ?
  `).run(status, commentsAdded, error ?? null, runId);

  db.prepare(`
    UPDATE sources
    SET status = ?, last_synced_at = datetime('now'), last_error = ?
    WHERE id = ?
  `).run(status, error ?? null, sourceId);
};

export const getRecentIngestionRuns = (limit = 10): (IngestionRun & { source_label: string; source_type: string })[] => {
  return db.prepare(`
    SELECT ir.*, s.label as source_label, s.type as source_type
    FROM ingestion_runs ir
    INNER JOIN sources s ON s.id = ir.source_id
    ORDER BY ir.started_at DESC
    LIMIT ?
  `).all(limit) as (IngestionRun & { source_label: string; source_type: string })[];
};
