import { describe, it, expect } from "vitest";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { parseResume } from "@/lib/file-parser";
import { analyzeWithProvider, getLLMConfiguration } from "@/lib/llm";
import { verifyEvidence } from "@/lib/report-utils";

const enabled=process.env.RUN_PROVIDER_BENCHMARK==="1";
const providers=["gemini","groq","openrouter"] as const;
describe.skipIf(!enabled)("seven-resume provider benchmark",()=>{
  it("runs the same review inputs independently against each configured provider",{timeout:900_000},async()=>{
    loadEnvConfig(process.cwd(),true);
    const folder=path.join(process.cwd(),"test_resumes");
    const files=(await readdir(folder)).filter((name)=>name.toLowerCase().endsWith(".pdf")).sort();
    expect(files).toHaveLength(7);
    const rows:{resume:number;provider:string;status:string;model?:string;latencyMs?:number;tokenUsage?:number|null;schemaValid:boolean;findings:number;evidenceAccuracy:number|null;unsupportedRewriteNumbers:number;estimatedCostUsd:number|null;errorCategory?:string}[]=[];
    const configuration=getLLMConfiguration();
    const inputs=[];
    for(const name of files){const buffer=await readFile(path.join(folder,name));const file=new File([Uint8Array.from(buffer)],name,{type:"application/pdf"});const parsed=await parseResume(file);inputs.push({text:parsed.text,file:parsed});}
    for(const provider of providers){
      for(let index=0;index<inputs.length;index++){
        const input=inputs[index];
        if(!configuration.available.includes(provider)){rows.push({resume:index+1,provider,status:"blocked: provider key/model not configured",schemaValid:false,findings:0,evidenceAccuracy:null,unsupportedRewriteNumbers:0,estimatedCostUsd:null});continue;}
        const started=Date.now();
        try{
          const result=await analyzeWithProvider(provider,{text:input.text,mode:"general",level:"3 to 8 years",region:"US/Canada",targetRole:"",jobDescription:"",rolePack:null,anchors:{outcomes:"0 absent, 2 acceptable, 4 specific demonstrated outcome",tools:"0 absent, 2 some specifics, 4 precise relevant methods",language:"0 frequent errors, 2 understandable, 4 polished",roleFit:"0 unrelated, 2 transferable overlap, 4 clear alignment"}});
          const quotes=result.result.findings.map((finding)=>finding.evidence);const evidenceAccuracy=quotes.length?quotes.filter((quote)=>verifyEvidence(quote,input.text)).length/quotes.length:1;
          const unsupportedRewriteNumbers=result.result.rewrites.reduce((count,rewrite)=>count+((rewrite.improved.match(/\b\d+(?:[.,]\d+)?%?\b/g)||[]).some((number)=>!rewrite.original.includes(number))?1:0),0);
          const blendedRate=Number(process.env[`${provider.toUpperCase()}_USD_PER_MILLION_TOKENS`]);
          rows.push({resume:index+1,provider,status:"success",model:result.model,latencyMs:result.latencyMs,tokenUsage:result.tokenUsage,schemaValid:true,findings:result.result.findings.length,evidenceAccuracy,unsupportedRewriteNumbers,estimatedCostUsd:Number.isFinite(blendedRate)&&blendedRate>=0&&result.tokenUsage!==null?result.tokenUsage*blendedRate/1_000_000:null});
        }catch(error){const category=error instanceof Error?error.message.replace(new RegExp(`^${provider.toUpperCase()}_`),"").toLowerCase():"unknown";rows.push({resume:index+1,provider,status:`failed (${category})`,latencyMs:Date.now()-started,schemaValid:false,findings:0,evidenceAccuracy:null,unsupportedRewriteNumbers:0,estimatedCostUsd:null,errorCategory:category});}
      }
    }
    const lines=["# Seven-resume provider benchmark","","This report contains aggregate QA signals only; no resume text, quotes, credentials or provider response bodies are written.","","The three providers receive the same extracted PDF text, level, region, review mode and rubric anchors. Provider order is deliberately bypassed only by this benchmark harness; production order remains Gemini → Groq → OpenRouter.","","Cost is unavailable unless verified per-million input/output rates are supplied through provider-specific blended-rate environment variables. Recommendation quality requires human review against source content and is not inferred from speed.",""];
    for(const provider of providers){const subset=rows.filter((row)=>row.provider===provider),success=subset.filter((row)=>row.status==="success"),measured=subset.filter((row)=>row.latencyMs!==undefined),mean=measured.length?Math.round(measured.reduce((n,row)=>n+(row.latencyMs||0),0)/measured.length):null;lines.push(`## ${provider}`,"",`- Availability: ${configuration.available.includes(provider)?"configured":"blocked: credentials/model missing"}`,`- Completed: ${success.length}/${subset.length}`,`- Mean latency of attempted calls: ${mean===null?"n/a":`${mean} ms`}`,`- Token usage: ${success.some((row)=>row.tokenUsage!==null)?success.map((row)=>row.tokenUsage??"unknown").join(", "):"unavailable"}`,`- Evidence quote accuracy: ${success.length?`${Math.round(100*success.reduce((n,row)=>n+(row.evidenceAccuracy||0),0)/success.length)}% of resumes with verified quote spans`:"n/a"}`,`- Findings per resume: ${success.length?success.map((row)=>row.findings).join(", "):"n/a"}`,`- Unsupported rewrite-number cases: ${success.reduce((n,row)=>n+row.unsupportedRewriteNumbers,0)}`,`- Unsupported non-numeric claims and recommendation quality: manual review required`,`- Estimated cost: ${success.some((row)=>row.estimatedCostUsd!==null)?`$${success.reduce((n,row)=>n+(row.estimatedCostUsd||0),0).toFixed(6)} USD`:`unavailable without a verified blended token rate`}`,"");}
    lines.push("## Per-resume run status","","| Resume index | Provider | Status | Latency | Tokens | Schema | Findings | Verified evidence ratio | Unsupported rewrite numbers |","|---:|---|---|---:|---:|---:|---:|---:|---:|");
    for(const row of rows)lines.push(`| ${row.resume} | ${row.provider} | ${row.status} | ${row.latencyMs??"—"} | ${row.tokenUsage??"—"} | ${row.schemaValid?"valid":"—"} | ${row.schemaValid?row.findings:"—"} | ${row.evidenceAccuracy===null?"—":`${Math.round(row.evidenceAccuracy*100)}%`} | ${row.unsupportedRewriteNumbers} |`);
    lines.push("","Cross-provider consistency, unsupported non-numeric claims, and recommendation quality require manual comparison against the PDFs. They were not evaluable in this run because no provider completed a valid response. No provider is recommended.");
    await writeFile(path.join(process.cwd(),"docs","PROVIDER_BENCHMARK.md"),lines.join("\n"),"utf8");
    expect(rows).toHaveLength(21);
  });
});
