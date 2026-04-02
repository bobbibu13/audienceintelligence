import { LinkedInClient } from "./client";
import { insertComment } from "@/db/queries/comments";
import db from "@/db/index";

export interface LinkedInFetchResult {
  added: number;
  skipped: number;
  error?: string;
}

export async function fetchLinkedInComments(
  sourceId: number,
  organizationId: string,
  accessToken?: string
): Promise<LinkedInFetchResult> {
  const client = new LinkedInClient(accessToken);
  let added = 0;
  let skipped = 0;

  try {
    const posts = await client.getOrganizationPosts(organizationId, 10);

    const insertBatch = db.transaction((items: Parameters<typeof insertComment["run"]>[]) => {
      for (const item of items) {
        const result = insertComment.run(...item);
        if (result.changes > 0) added++;
        else skipped++;
      }
    });

    for (const post of posts) {
      const comments = await client.getPostComments(post.id);
      const batch: Parameters<typeof insertComment["run"]>[] = [];

      for (const comment of comments) {
        batch.push([
          sourceId,
          comment.id,
          comment.author,
          comment.text,
          comment.publishedAt,
          JSON.stringify({ postId: comment.postId }),
        ]);
      }

      insertBatch(batch);
    }
  } catch (e) {
    return { added, skipped, error: (e as Error).message };
  }

  return { added, skipped };
}
