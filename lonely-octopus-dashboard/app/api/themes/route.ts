import { NextRequest, NextResponse } from "next/server";
import { requireAuth, isAuthError } from "@/lib/auth/middleware";
import { getAllThemes } from "@/db/queries/themes";

export async function GET(request: NextRequest) {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const { searchParams } = new URL(request.url);
  const sourceParam = searchParams.get("source");
  const sourceIds = sourceParam ? sourceParam.split(",").map(Number).filter(Boolean) : undefined;

  const themes = getAllThemes(sourceIds);
  return NextResponse.json({ themes });
}
