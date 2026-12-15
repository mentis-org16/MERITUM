import { NextResponse } from "next/server";
import { getLLMConfiguration } from "@/lib/llm";

export async function GET() {
  const { configured: aiConfigured, provider, model } = getLLMConfiguration();
  return NextResponse.json({
    ok: true,
    aiConfigured,
    provider: aiConfigured ? provider : "awaiting-configuration",
    model: aiConfigured ? model : undefined,
  }, { headers: { "cache-control": "no-store" } });
}
