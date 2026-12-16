import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/supabase";
import { codeSession } from "@/lib/sessions";
import { lookupCode } from "@/lib/codes";
import { isJson, originGuard } from "@/lib/api-utils";
import { reportSafe } from "@/lib/report-utils";

type Context = { params: Promise<{ token: string }> };
const validToken = (token: string) => /^[A-Za-z0-9_-]{43}$/.test(token);

export async function GET(_req: NextRequest, { params }: Context) {
  const { token } = await params;
  if (!validToken(token)) return NextResponse.json({ error: "Report not found or expired." }, { status: 404 });
  try {
    const { data, error } = await db().from("reports").select("id,public_token,mode,level,region,target_role,score,band,result,created_at,expires_at").eq("public_token", token).gt("expires_at", new Date().toISOString()).maybeSingle();
    if (error || !data) return NextResponse.json({ error: "Report not found or expired." }, { status: 404 });
    const result = reportSafe(data.result,data.score);
    if (!result) return NextResponse.json({ error: "Report not found or expired." }, { status: 404 });
    return NextResponse.json({ report: { ...data, result } }, { headers: { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow, noarchive" } });
  } catch { return NextResponse.json({ error: "Report not found or expired." }, { status: 404 }); }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const denied = originGuard(req); if (denied) return denied;
  if (!isJson(req)) return NextResponse.json({ error: "Invalid request." }, { status: 415 });
  const { token } = await params; if (!validToken(token)) return NextResponse.json({ error: "Report not found or expired." }, { status: 404 });
  let supplied = ""; try { supplied = String((await req.json()).code || ""); } catch { return NextResponse.json({ error: "Request could not be verified." }, { status: 400 }); }
  try {
    const { data: report } = await db().from("reports").select("id,code_id").eq("public_token", token).maybeSingle();
    if (!report) return NextResponse.json({ ok: true });
    let allowed = await codeSession() === report.code_id;
    if (!allowed && supplied) { const code = await lookupCode(supplied); allowed = code?.id === report.code_id; }
    if (!allowed) return NextResponse.json({ error: "Open the report with its access code before deleting it." }, { status: 403 });
    const { error } = await db().from("reports").delete().eq("id", report.id); if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "We could not delete the report. Please try again." }, { status: 503 }); }
}
