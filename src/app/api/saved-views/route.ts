import { NextResponse } from "next/server";
import { listSavedViews, saveSavedView } from "@/app/actions/saved-views";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const scope = url.searchParams.get("scope");
  if (!scope) return NextResponse.json({ error: "Missing scope" }, { status: 400 });

  const result = await listSavedViews(scope);
  if (!result || (result as any).error) {
    return NextResponse.json({ error: (result as any).error ?? "Unknown" }, { status: 500 });
  }
  return NextResponse.json({ views: (result as any).views ?? [] });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

  const result = await saveSavedView(body);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true, id: result.id });
}
