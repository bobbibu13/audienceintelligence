import { NextRequest, NextResponse } from "next/server";
import { requireAuth, isAuthError } from "@/lib/auth/middleware";
import { getSourceById, startIngestionRun, finishIngestionRun, insertSource } from "@/db/queries/sources";
import { importCSV } from "@/lib/csv/parser";
import type { CSVColumnMapping } from "@/lib/csv/parser";

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const mappingRaw = formData.get("mapping") as string | null;
  const label = (formData.get("label") as string) || "CSV Import";
  let sourceId = formData.get("sourceId") ? parseInt(formData.get("sourceId") as string) : null;

  if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });
  if (!mappingRaw) return NextResponse.json({ error: "Column mapping required" }, { status: 400 });

  const mapping = JSON.parse(mappingRaw) as CSVColumnMapping;
  if (!mapping.body) {
    return NextResponse.json({ error: "Must map a 'body' column" }, { status: 400 });
  }

  const csvText = await file.text();

  // Create a CSV source if not provided
  if (!sourceId) {
    sourceId = insertSource({ type: "csv", label, external_id: null, config: {} });
  }

  const source = getSourceById(sourceId);
  if (!source) return NextResponse.json({ error: "Source not found" }, { status: 404 });

  const runId = startIngestionRun(sourceId);

  try {
    const result = importCSV(csvText, sourceId, mapping);
    finishIngestionRun(runId, sourceId, "success", result.added);
    return NextResponse.json({
      success: true,
      added: result.added,
      skipped: result.skipped,
      errors: result.errors,
    });
  } catch (e) {
    const error = (e as Error).message;
    finishIngestionRun(runId, sourceId, "error", 0, error);
    return NextResponse.json({ error }, { status: 500 });
  }
}
