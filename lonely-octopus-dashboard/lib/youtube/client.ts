import { google } from "googleapis";

export function getYouTubeClient(apiKey?: string) {
  return google.youtube({
    version: "v3",
    auth: apiKey || process.env.YOUTUBE_API_KEY,
  });
}
