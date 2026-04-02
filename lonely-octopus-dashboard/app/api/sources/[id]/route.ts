import { NextRequest, NextResponse } from "next/server";
import { requireAuth, isAuthError } from "@/lib/auth/middleware";
import { deleteSource } from "@/db/queries/sources";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const { id } = await params;
  const sourceId = parseInt(id);
  if (isNaN(sourceId)) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

  deleteSource.run(sourceId);
  return NextResponse.json({ success: true });
}
