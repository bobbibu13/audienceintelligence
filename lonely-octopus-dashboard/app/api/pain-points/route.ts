import { NextRequest, NextResponse } from "next/server";
import { requireAuth, isAuthError } from "@/lib/auth/middleware";
import { getPainPoints } from "@/db/queries/painPoints";

export async function GET(request: NextRequest) {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const { searchParams } = new URL(request.url);
  const severity = searchParams.get("severity") ? parseInt(searchParams.get("severity")!) : undefined;
  const category = searchParams.get("category") || undefined;
  const themeId = searchParams.get("theme") ? parseInt(searchParams.get("theme")!) : undefined;
  const resolvedParam = searchParams.get("resolved");
  const resolved = resolvedParam === null ? undefined : resolvedParam === "true";
  const page = parseInt(searchParams.get("page") || "1");

  const { painPoints, total } = getPainPoints({ severity, category, themeId, resolved, page });
  return NextResponse.json({ painPoints, total });
}
