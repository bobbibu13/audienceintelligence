// LinkedIn API client
// Note: LinkedIn's API access is restrictive. This implementation uses
// the LinkedIn Marketing API / Community Management API.
// For most use cases, manual CSV export is the reliable fallback.

export interface LinkedInPost {
  id: string;
  text: string;
  publishedAt: string;
  likeCount: number;
  commentCount: number;
}

export interface LinkedInComment {
  id: string;
  text: string;
  author: string;
  publishedAt: string;
  postId: string;
}

export class LinkedInClient {
  private accessToken: string;
  private baseUrl = "https://api.linkedin.com/v2";

  constructor(accessToken?: string) {
    this.accessToken = accessToken || process.env.LINKEDIN_ACCESS_TOKEN || "";
  }

  private async request<T>(path: string, params?: Record<string, string>): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);
    if (params) {
      Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    }

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "X-Restli-Protocol-Version": "2.0.0",
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`LinkedIn API error ${response.status}: ${error}`);
    }

    return response.json();
  }

  async getOrganizationPosts(organizationId: string, count = 10): Promise<LinkedInPost[]> {
    try {
      const data = await this.request<{ elements: unknown[] }>(`/ugcPosts`, {
        q: "authors",
        authors: `List(urn:li:organization:${organizationId})`,
        count: String(count),
      });

      return (data.elements || []).map((post: unknown) => {
        const p = post as Record<string, unknown>;
        return {
          id: p.id as string,
          text: (((p.specificContent as Record<string, unknown>)?.["com.linkedin.ugc.ShareContent"] as Record<string, unknown>)?.shareCommentary as Record<string, unknown>)?.text as string || "",
          publishedAt: new Date((p.created as Record<string, unknown>)?.time as number).toISOString(),
          likeCount: 0,
          commentCount: 0,
        };
      });
    } catch {
      return [];
    }
  }

  async getPostComments(postId: string): Promise<LinkedInComment[]> {
    try {
      const data = await this.request<{ elements: unknown[] }>(`/socialActions/${postId}/comments`);

      return (data.elements || []).map((comment: unknown) => {
        const c = comment as Record<string, unknown>;
        return {
          id: c.id as string,
          text: (c.message as Record<string, unknown>)?.text as string || "",
          author: c.actor as string || "Unknown",
          publishedAt: new Date((c.created as Record<string, unknown>)?.time as number).toISOString(),
          postId,
        };
      });
    } catch {
      return [];
    }
  }
}
