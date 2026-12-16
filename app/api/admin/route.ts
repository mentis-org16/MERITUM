import { NextResponse } from "next/server";
import { adminSession } from "@/lib/sessions";
import { db } from "@/lib/supabase";

export async function GET(request: Request) {
  if (!await adminSession()) return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  try {
    const params = new URL(request.url).searchParams;
    const page = (name: string) => { const value = Number(params.get(name) || 0); return Number.isInteger(value) && value >= 0 && value < 100000 ? value : 0; };
    const range = (name: string) => { const start = page(name) * 40; return [start, start + 39] as const; };
    const [codes, requests, reports, audit, overview] = await Promise.all([
      db().from("codes").select("id,label,code_hint,status,analyses_allowed,analyses_used,created_at,redeemed_at,reissued_from").order("created_at", { ascending: false }).range(...range("codesPage")),
      db().from("requests").select("id,type,name,whatsapp,report_id,note,status,created_at,reports(score,mode,target_role)").order("created_at", { ascending: false }).range(...range("requestsPage")),
      db().from("reports").select("id,score,mode,target_role,created_at,code_id").order("created_at", { ascending: false }).range(...range("reportsPage")),
      db().from("admin_audit").select("id,action,created_at").order("created_at", { ascending: false }).range(...range("auditPage")),
      db().rpc("admin_overview"),
    ]);
    if (codes.error || requests.error || reports.error || audit.error || overview.error || !overview.data?.[0]) throw new Error();
    const stats = overview.data[0];
    return NextResponse.json({
      codes: codes.data || [],
      requests: requests.data || [],
      reports: reports.data || [],
      audit: audit.data || [],
      stats: {
        codesIssued: stats.codes_issued,
        codesRedeemed: stats.codes_redeemed,
        codesUsed: stats.codes_used,
        reviews: stats.reviews,
        averageScore: stats.average_score,
        under80: stats.under_80,
      },
      pages: { codes: page("codesPage"), requests: page("requestsPage"), reports: page("reportsPage"), audit: page("auditPage") },
    }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Admin data is unavailable." }, { status: 503 });
  }
}
