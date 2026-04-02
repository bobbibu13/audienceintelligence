import { NextRequest, NextResponse } from "next/server";
import { requireAuth, isAuthError } from "@/lib/auth/middleware";
import { getSourceById, startIngestionRun, finishIngestionRun } from "@/db/queries/sources";
import { fetchLinkedInComments } from "@/lib/linkedin/fetchPosts";

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const { sourceId } = await request.json();
  if (!sourceId) return NextResponse.json({ error: "sourceId required" }, { status: 400 });

  const source = getSourceById(sourceId);
  if (!source || source.type !== "linkedin") {
    return NextResponse.json({ error: "LinkedIn source not found" }, { status: 404 });
  }

  const config = JSON.parse(source.config) as { accessToken?: string; organizationId?: string };
  const organizationId = config.organizationId || source.external_id || "";

  if (!organizationId) {
    return NextResponse.json({ error: "Organization ID not configured" }, { status: 400 });
  }

  const runId = startIngestionRun(sourceId);

  try {
    const result = await fetchLinkedInComments(
      sourceId,
      organizationId,
      config.accessToken
    );

    finishIngestionRun(runId, sourceId, "success", result.added, result.error);
    return NextResponse.json({ success: true, added: result.added, skipped: result.skipped });
  } catch (e) {
    const error = (e as Error).message;
    finishIngestionRun(runId, sourceId, "error", 0, error);
    return NextResponse.json({ error }, { status: 500 });
  }
}
