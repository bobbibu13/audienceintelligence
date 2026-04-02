import { NextResponse } from "next/server";
import { requireAuth, isAuthError } from "@/lib/auth/middleware";
import { getRecommendations, insertRecommendation, clearRecommendations, getLatestClusterRun } from "@/db/queries/clusterRuns";
import { getTopPainPoints } from "@/db/queries/painPoints";
import { generateFeatureRecommendations } from "@/lib/claude/featureRecommendations";

export async function GET() {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const recs = getRecommendations();
  const run = getLatestClusterRun();
  return NextResponse.json({ recommendations: recs, generatedAt: run?.finished_at || null });
}

export async function POST() {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const painPoints = getTopPainPoints(10);
  if (painPoints.length < 3) {
    return NextResponse.json(
      { error: "Need at least 3 pain points to generate recommendations. Run clustering first." },
      { status: 400 }
    );
  }

  const recommendations = await generateFeatureRecommendations(painPoints);

  clearRecommendations();
  for (const rec of recommendations) {
    insertRecommendation({
      title: rec.title,
      rationale: rec.rationale,
      priority: rec.priority,
      linkedThemeIds: rec.linkedThemeIds,
      linkedPainPointIds: rec.linkedPainPointIds,
    });
  }

  const saved = getRecommendations();
  return NextResponse.json({ recommendations: saved, count: saved.length });
}
