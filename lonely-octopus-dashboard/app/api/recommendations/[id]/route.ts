import { NextRequest, NextResponse } from "next/server";
import { requireAuth, isAuthError } from "@/lib/auth/middleware";
import { dismissRecommendation } from "@/db/queries/clusterRuns";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const { id } = await params;
  const recId = parseInt(id);
  if (isNaN(recId)) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

  const body = await request.json();
  if (body.is_dismissed) {
    dismissRecommendation.run(recId);
  }

  return NextResponse.json({ success: true });
}
