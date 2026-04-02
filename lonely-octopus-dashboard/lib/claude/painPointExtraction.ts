import { callAI } from "@/lib/ai/client";

export interface ExtractedPainPoint {
  title: string;
  description: string;
  category: "pain_point" | "feature_request" | "competitor_frustration";
  severity: number;
  frequency: number; // estimated % of comments (0–100)
}

export async function extractPainPoints(
  themeName: string,
  comments: { body: string; id: number }[]
): Promise<ExtractedPainPoint[]> {
  if (comments.length === 0) return [];

  const sample = comments.slice(0, 40);
  const commentText = sample
    .map((c, i) => `[${i + 1}] ${c.body.replace(/\s+/g, " ").trim().slice(0, 300)}`)
    .join("\n");

  const prompt = `You are analyzing user feedback about the theme: "${themeName}"

Here are ${sample.length} representative comments:
${commentText}

Extract 3-8 distinct pain points, feature requests, or competitor frustrations users express.

For each, return:
- title: 5-8 word action-oriented label
- description: 1-2 sentences explaining the issue
- category: one of "pain_point", "feature_request", or "competitor_frustration"
- severity: 1 (minor inconvenience) to 5 (critical blocker)
- frequency: estimated % of comments expressing this (0-100)

Respond with ONLY valid JSON array. No markdown.

[
  {
    "title": "No Clear Learning Path for Beginners",
    "description": "Users don't know where to start and feel overwhelmed by the amount of content without a structured progression.",
    "category": "pain_point",
    "severity": 4,
    "frequency": 35
  }
]`;

  const text = await callAI(prompt, 2048);

  try {
    return JSON.parse(text) as ExtractedPainPoint[];
  } catch {
    const match = text.match(/\[[\s\S]*\]/);
    if (match) {
      try {
        return JSON.parse(match[0]) as ExtractedPainPoint[];
      } catch {
        return [];
      }
    }
    return [];
  }
}
