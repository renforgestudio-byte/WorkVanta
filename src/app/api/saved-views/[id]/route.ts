import { NextResponse } from "next/server";
import { updateSavedView, deleteSavedView } from "@/app/actions/saved-views";

export async function PUT(request: Request, { params }: any) {
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

  body.id = params.id;
  const result = await updateSavedView(body);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true, id: result.id });
}

export async function DELETE(request: Request, { params }: any) {
  const result = await deleteSavedView({ id: params.id });
  if (result.error) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true, id: result.id });
}
