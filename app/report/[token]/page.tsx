import { notFound } from "next/navigation";
import { db } from "@/lib/supabase";
import { PageTitle } from "@/components/site";
import { ReportView } from "@/components/report-view";
import { reportSafe } from "@/lib/report-utils";

export const dynamic = "force-dynamic";
export async function generateMetadata() { return { title: "Your resume review", robots: { index: false, follow: false, noarchive: true } }; }

export default async function ReportPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) notFound();
  const { data, error } = await db().from("reports").select("id,public_token,mode,level,region,target_role,score,band,result,created_at,expires_at").eq("public_token", token).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (error || !data) notFound();
  const result = reportSafe(data.result,data.score);
  if (!result) notFound();
  return <main className="section report-page"><PageTitle label="MERITUM / REPORT" title="Your review." description="A structured guide based on the information in your resume. Different employers and ATS products behave differently."/><div className="wrap" style={{ marginTop: 40 }}><ReportView report={{ ...data, result }}/></div></main>;
}
