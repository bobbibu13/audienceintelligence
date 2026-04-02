import { NextRequest, NextResponse } from "next/server";
import { requireAuth, isAuthError } from "@/lib/auth/middleware";
import { getAllSources, insertSource } from "@/db/queries/sources";

export async function GET() {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const sources = getAllSources();
  return NextResponse.json({ sources });
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const body = await request.json();
  const { type, label, externalId, config } = body;

  if (!type || !label) {
    return NextResponse.json({ error: "type and label are required" }, { status: 400 });
  }

  if (!["youtube", "linkedin", "csv"].includes(type)) {
    return NextResponse.json({ error: "Invalid source type" }, { status: 400 });
  }

  const id = insertSource({ type, label, external_id: externalId, config: config || {} });
  return NextResponse.json({ id, success: true });
}
