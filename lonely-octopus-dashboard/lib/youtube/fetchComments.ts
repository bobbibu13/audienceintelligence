import { getYouTubeClient } from "./client";
import { insertComment } from "@/db/queries/comments";
import db from "@/db/index";

export interface YouTubeCommentResult {
  added: number;
  skipped: number;
  error?: string;
}

export function extractVideoId(urlOrId: string): string | null {
  // Already a video ID (11 chars, alphanumeric + _ -)
  if (/^[a-zA-Z0-9_-]{11}$/.test(urlOrId)) return urlOrId;

  try {
    const url = new URL(urlOrId);
    if (url.hostname === "youtu.be") return url.pathname.slice(1);
    return url.searchParams.get("v");
  } catch {
    return null;
  }
}

export async function fetchVideoComments(
  sourceId: number,
  videoId: string,
  apiKey?: string,
  maxResults = 500
): Promise<YouTubeCommentResult> {
  const youtube = getYouTubeClient(apiKey);
  let added = 0;
  let skipped = 0;
  let pageToken: string | undefined;

  const insertBatch = db.transaction((items: Parameters<typeof insertComment["run"]>[]) => {
    for (const item of items) {
      const result = insertComment.run(...item);
      if (result.changes > 0) added++;
      else skipped++;
    }
  });

  do {
    const response = await youtube.commentThreads.list({
      part: ["snippet"],
      videoId,
      maxResults: 100,
      pageToken,
      textFormat: "plainText",
      order: "time",
    });

    const items = response.data.items || [];
    const batch: Parameters<typeof insertComment["run"]>[] = [];

    for (const item of items) {
      const top = item.snippet?.topLevelComment?.snippet;
      if (!top?.textDisplay) continue;

      batch.push([
        sourceId,
        item.snippet?.topLevelComment?.id || null,
        top.authorDisplayName || null,
        top.textDisplay,
        top.publishedAt || null,
        JSON.stringify({
          likeCount: top.likeCount || 0,
          replyCount: item.snippet?.totalReplyCount || 0,
          videoId,
        }),
      ]);
    }

    insertBatch(batch);
    pageToken = response.data.nextPageToken || undefined;

    if (added + skipped >= maxResults) break;
  } while (pageToken);

  return { added, skipped };
}

export async function resolveChannelHandle(
  handle: string,
  apiKey?: string
): Promise<string | null> {
  const youtube = getYouTubeClient(apiKey);
  // Strip leading @ if present
  const cleanHandle = handle.replace(/^@/, "");

  const response = await youtube.channels.list({
    part: ["id"],
    forHandle: cleanHandle,
  });

  return response.data.items?.[0]?.id || null;
}

export async function fetchChannelVideos(
  channelId: string,
  apiKey?: string,
  maxVideos = 10
): Promise<string[]> {
  const youtube = getYouTubeClient(apiKey);

  const response = await youtube.search.list({
    part: ["id"],
    channelId,
    maxResults: maxVideos,
    order: "date",
    type: ["video"],
  });

  return (response.data.items || [])
    .map((item) => item.id?.videoId)
    .filter(Boolean) as string[];
}
