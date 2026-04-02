import { NextRequest, NextResponse } from "next/server";
import { requireAuth, isAuthError } from "@/lib/auth/middleware";
import { getSourceById, startIngestionRun, finishIngestionRun } from "@/db/queries/sources";
import { fetchVideoComments, fetchChannelVideos, extractVideoId, resolveChannelHandle } from "@/lib/youtube/fetchComments";

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const { sourceId } = await request.json();
  if (!sourceId) return NextResponse.json({ error: "sourceId required" }, { status: 400 });

  const source = getSourceById(sourceId);
  if (!source || source.type !== "youtube") {
    return NextResponse.json({ error: "YouTube source not found" }, { status: 404 });
  }

  const config = JSON.parse(source.config) as {
    apiKey?: string;
    videoId?: string;
    channelId?: string;
    handle?: string;
  };
  const apiKey = config.apiKey || process.env.YOUTUBE_API_KEY;

  const runId = startIngestionRun(sourceId);
  let totalAdded = 0;
  let totalSkipped = 0;

  try {
    // Resolve handle to channel ID if needed
    let channelId = config.channelId;
    const handle = config.handle || (source.external_id?.startsWith("@") ? source.external_id : null);
    if (!channelId && handle) {
      channelId = (await resolveChannelHandle(handle, apiKey)) || undefined;
      if (!channelId) {
        finishIngestionRun(runId, sourceId, "error", 0, `Could not resolve handle ${handle} to channel ID`);
        return NextResponse.json({ error: `Could not resolve handle ${handle}` }, { status: 400 });
      }
    }

    const externalId = source.external_id || "";
    const videoId = config.videoId || extractVideoId(externalId);

    if (videoId) {
      // Single video mode
      const result = await fetchVideoComments(sourceId, videoId, apiKey);
      totalAdded += result.added;
      totalSkipped += result.skipped;
    } else if (channelId) {
      // Channel mode — fetch latest 10 videos
      const videoIds = await fetchChannelVideos(channelId, apiKey, 10);
      for (const vid of videoIds) {
        const result = await fetchVideoComments(sourceId, vid, apiKey, 200);
        totalAdded += result.added;
        totalSkipped += result.skipped;
      }
    }

    finishIngestionRun(runId, sourceId, "success", totalAdded);
    return NextResponse.json({ success: true, added: totalAdded, skipped: totalSkipped });
  } catch (e) {
    const error = (e as Error).message;
    finishIngestionRun(runId, sourceId, "error", 0, error);
    return NextResponse.json({ error }, { status: 500 });
  }
}
