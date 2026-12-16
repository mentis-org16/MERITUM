import { NextResponse } from "next/server";
import { getLLMConfiguration } from "@/lib/llm";
import { db } from "@/lib/supabase";

export async function GET() {
  const aiConfigured=getLLMConfiguration().configured;
  let databaseReady=false;
  if(process.env.SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY){
    try{const {error}=await db().from("codes").select("id").limit(1);databaseReady=!error}catch{databaseReady=false}
  }
  const ready=aiConfigured&&databaseReady;
  return NextResponse.json({
    ok: ready,
    ready,
    services:{database:databaseReady,llm:aiConfigured},
  }, { status:ready?200:503,headers: { "cache-control": "no-store" } });
}
