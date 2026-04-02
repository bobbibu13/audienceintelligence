import { NextResponse } from "next/server";
import { requireAuth, isAuthError } from "@/lib/auth/middleware";
import { getAllSources, startIngestionRun, finishIngestionRun } from "@/db/queries/sources";
import { fetchVideoComments, extractVideoId } from "@/lib/youtube/fetchComments";
import { fetchLinkedInComments } from "@/lib/linkedin/fetchPosts";
import db from "@/db/index";

export async function POST() {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const sources = getAllSources();
  let refreshed = 0;
  let errors = 0;

  const logId = (db.prepare(
    "INSERT INTO refresh_log (trigger_type) VALUES ('manual')"
  ).run()).lastInsertRowid;

  for (const source of sources) {
    const runId = startIngestionRun(source.id);
    const config = JSON.parse(source.config) as Record<string, string>;

    try {
      if (source.type === "youtube") {
        const videoId = config.videoId || extractVideoId(source.external_id || "") || source.external_id || "";
        if (videoId) {
          const result = await fetchVideoComments(source.id, videoId, config.apiKey);
          finishIngestionRun(runId, source.id, "success", result.added);
          refreshed++;
        }
      } else if (source.type === "linkedin") {
        const orgId = config.organizationId || source.external_id || "";
        if (orgId) {
          const result = await fetchLinkedInComments(source.id, orgId, config.accessToken);
          finishIngestionRun(runId, source.id, result.error ? "error" : "success", result.added, result.error);
          refreshed++;
        }
      }
      // CSV sources are not auto-refreshed
    } catch (e) {
      const error = (e as Error).message;
      finishIngestionRun(runId, source.id, "error", 0, error);
      errors++;
    }
  }

  db.prepare(
    "UPDATE refresh_log SET status = ?, sources_refreshed = ? WHERE id = ?"
  ).run(errors === 0 ? "success" : errors < sources.length ? "partial" : "error", refreshed, logId);

  return NextResponse.json({ success: true, refreshed, errors });
}
