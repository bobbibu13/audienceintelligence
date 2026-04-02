import { callAI } from "@/lib/ai/client";
import type { PainPoint } from "@/types/db";

export interface FeatureRecommendation {
  title: string;
  rationale: string;
  priority: number; // 1 (highest) – 5 (lowest)
  linkedPainPointIds: number[];
  linkedThemeIds: number[];
}

export async function generateFeatureRecommendations(
  painPoints: PainPoint[]
): Promise<FeatureRecommendation[]> {
  if (painPoints.length === 0) return [];

  const ppList = painPoints
    .map(
      (pp) =>
        `[PP${pp.id}] ${pp.title} (severity: ${pp.severity}/5, frequency: ${pp.frequency} mentions, category: ${pp.category})\n  → ${pp.description}`
    )
    .join("\n\n");

  const prompt = `You are a product strategist at an AI education company (Lonely Octopus).

Based on these ${painPoints.length} audience pain points collected from YouTube comments, cohort feedback, and LinkedIn:

${ppList}

Suggest 5-8 concrete product features or improvements that would meaningfully address these pain points.

For each recommendation:
- title: 4-8 word feature name
- rationale: 2-3 sentences explaining why this feature addresses the pain and what impact it would have
- priority: 1 (highest impact, easiest) to 5 (lowest priority)
- linkedPainPointIds: array of PP ids (e.g. [1, 3, 7]) this addresses

Return ONLY valid JSON array. No markdown.

[
  {
    "title": "Structured AI Learning Roadmap",
    "rationale": "Multiple high-severity pain points indicate users feel lost without guidance. A curated learning path with milestones would directly address the navigation confusion and reduce churn among beginners. This is the highest-leverage improvement given it appears in 40% of feedback.",
    "priority": 1,
    "linkedPainPointIds": [1, 4, 6]
  }
]`;

  const text = await callAI(prompt, 3000);

  try {
    const parsed = JSON.parse(text) as Omit<FeatureRecommendation, "linkedThemeIds">[];
    return parsed.map((r) => ({ ...r, linkedThemeIds: [] }));
  } catch {
    const match = text.match(/\[[\s\S]*\]/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]) as Omit<FeatureRecommendation, "linkedThemeIds">[];
        return parsed.map((r) => ({ ...r, linkedThemeIds: [] }));
      } catch {
        return [];
      }
    }
    return [];
  }
}
