import { NextRequest, NextResponse } from "next/server";
import { requireAuth, isAuthError } from "@/lib/auth/middleware";
import { getThemeById } from "@/db/queries/themes";
import { getCommentsByTheme } from "@/db/queries/comments";
import { getPainPoints } from "@/db/queries/painPoints";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ themeId: string }> }
) {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const { themeId } = await params;
  const id = parseInt(themeId);
  if (isNaN(id)) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

  const theme = getThemeById(id);
  if (!theme) return NextResponse.json({ error: "Theme not found" }, { status: 404 });

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = 20;
  const offset = (page - 1) * limit;

  const comments = getCommentsByTheme(id, limit, offset);
  const { painPoints } = getPainPoints({ themeId: id });

  return NextResponse.json({ theme, comments, total: theme.comment_count, painPoints });
}
