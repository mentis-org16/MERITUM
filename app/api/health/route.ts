import { NextResponse } from "next/server";
import { db } from "@/lib/supabase";
import { serverConfigurationStatus } from "@/lib/config-validation";

export async function GET() {
  const configuration=serverConfigurationStatus();
  const aiConfigured=configuration.llm;
  let databaseReady=false;
  if(configuration.database){
    try{const {error}=await db().from("codes").select("id").limit(1);databaseReady=!error}catch{databaseReady=false}
  }
  const ready=aiConfigured&&databaseReady&&configuration.auth&&configuration.cron;
  return NextResponse.json({
    ok: ready,
    ready,
    services:{database:databaseReady,llm:aiConfigured,authentication:configuration.auth,cron:configuration.cron},
  }, { status:ready?200:503,headers: { "cache-control": "no-store" } });
}
