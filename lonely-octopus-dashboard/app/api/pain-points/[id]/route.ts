import { NextRequest, NextResponse } from "next/server";
import { requireAuth, isAuthError } from "@/lib/auth/middleware";
import { getPainPointById, updatePainPoint } from "@/db/queries/painPoints";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const { id } = await params;
  const ppId = parseInt(id);
  if (isNaN(ppId)) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

  const pp = getPainPointById(ppId);
  if (!pp) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json();
  const isResolved = body.is_resolved !== undefined ? (body.is_resolved ? 1 : 0) : pp.is_resolved;
  const severity = body.severity !== undefined ? body.severity : pp.severity;

  updatePainPoint.run(isResolved, severity, ppId);
  return NextResponse.json({ success: true });
}
