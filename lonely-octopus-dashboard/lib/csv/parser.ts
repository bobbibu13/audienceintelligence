import Papa from "papaparse";
import { insertComment } from "@/db/queries/comments";
import db from "@/db/index";

export interface CSVColumnMapping {
  body: string;
  author?: string;
  published_at?: string;
  external_id?: string;
}

export interface CSVParseResult {
  added: number;
  skipped: number;
  errors: string[];
  preview?: Record<string, string>[];
}

export function parseCSVPreview(csvText: string, limit = 10): {
  headers: string[];
  rows: Record<string, string>[];
} {
  const result = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    preview: limit,
  });

  return {
    headers: result.meta.fields || [],
    rows: result.data,
  };
}

export function importCSV(
  csvText: string,
  sourceId: number,
  mapping: CSVColumnMapping
): CSVParseResult {
  const errors: string[] = [];

  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
    transform: (v) => v.trim(),
  });

  if (parsed.errors.length > 0) {
    errors.push(...parsed.errors.map((e) => `Row ${e.row}: ${e.message}`));
  }

  const rows = parsed.data.filter((row) => {
    const body = row[mapping.body];
    return body && body.length >= 5;
  });

  let added = 0;
  let skipped = 0;

  const insertBatch = db.transaction((items: Parameters<typeof insertComment["run"]>[]) => {
    for (const item of items) {
      const result = insertComment.run(...item);
      if (result.changes > 0) added++;
      else skipped++;
    }
  });

  const batch: Parameters<typeof insertComment["run"]>[] = [];

  for (const row of rows) {
    const body = row[mapping.body];
    if (!body) continue;

    const author = mapping.author ? row[mapping.author] || null : null;
    const publishedAt = mapping.published_at ? row[mapping.published_at] || null : null;
    const externalId = mapping.external_id ? row[mapping.external_id] || null : null;

    // Normalize date
    let normalizedDate: string | null = null;
    if (publishedAt) {
      try {
        normalizedDate = new Date(publishedAt).toISOString();
      } catch {
        normalizedDate = null;
      }
    }

    batch.push([sourceId, externalId, author, body, normalizedDate, JSON.stringify({ csv: true })]);
  }

  insertBatch(batch);

  return { added, skipped, errors };
}
