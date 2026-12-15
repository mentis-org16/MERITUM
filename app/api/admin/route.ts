import { NextResponse } from "next/server";
import { adminSession } from "@/lib/sessions";
import { db } from "@/lib/supabase";
import { rebuildPrice, reviewPrice } from "@/lib/config";

export async function GET() {
  if (!await adminSession()) return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  try {
    const [codes, requests, reports, audit] = await Promise.all([
      db().from("codes").select("id,label,code_hint,status,analyses_allowed,analyses_used,created_at,redeemed_at,reissued_from").order("created_at", { ascending: false }).limit(250),
      db().from("requests").select("id,type,name,whatsapp,report_id,note,status,created_at,reports(score,mode,target_role)").order("created_at", { ascending: false }).limit(250),
      db().from("reports").select("id,score,mode,target_role,created_at,code_id").order("created_at", { ascending: false }).limit(1000),
      db().from("admin_audit").select("id,action,created_at").order("created_at", { ascending: false }).limit(100),
    ]);
    if (codes.error || requests.error || reports.error || audit.error) throw new Error();
    const allReports = reports.data || [];
    const allCodes = codes.data || [];
    const allRequests = requests.data || [];
    return NextResponse.json({
      codes: allCodes,
      requests: allRequests,
      reports: allReports,
      audit: audit.data || [],
      stats: {
        codesIssued: allCodes.length,
        codesRedeemed: allCodes.filter((code) => code.redeemed_at).length,
        reviews: allReports.length,
        averageScore: allReports.length ? Math.round(allReports.reduce((total, report) => total + report.score, 0) / allReports.length) : 0,
        under80: allReports.length ? Math.round(100 * allReports.filter((report) => report.score < 80).length / allReports.length) : 0,
        estimatedRevenue: allCodes.filter((code) => code.status === "used").length * reviewPrice() + allRequests.filter((request) => request.type === "rebuild" && request.status === "handled").length * rebuildPrice(),
      },
    }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Admin data is unavailable." }, { status: 503 });
  }
}
