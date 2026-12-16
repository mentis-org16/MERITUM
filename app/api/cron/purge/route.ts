import {NextRequest,NextResponse} from "next/server";
import {db} from "@/lib/supabase";

export async function GET(req:NextRequest){
  const auth=req.headers.get("authorization")||"";
  if(!process.env.CRON_SECRET||auth!==`Bearer ${process.env.CRON_SECRET}`)return NextResponse.json({error:"Not authorised."},{status:401});
  const now=new Date().toISOString(),old=new Date(Date.now()-86400000).toISOString(),requestsBefore=new Date(Date.now()-90*86400000).toISOString(),auditBefore=new Date(Date.now()-365*86400000).toISOString();
  try{
    const [reports,limits,codes,requests,audit]=await Promise.all([
      db().from("reports").delete().lt("expires_at",now),
      db().from("rate_limits").delete().lt("window_start",old),
      db().from("codes").update({status:"void",processing_since:null,processing_token:null}).in("status",["unused","active"]).lt("expires_at",now),
      db().from("requests").delete().lt("created_at",requestsBefore),
      db().from("admin_audit").delete().lt("created_at",auditBefore),
    ]);
    if(reports.error||limits.error||codes.error||requests.error||audit.error)throw new Error();
    return NextResponse.json({ok:true});
  }catch{return NextResponse.json({error:"Purge failed."},{status:503});}
}
