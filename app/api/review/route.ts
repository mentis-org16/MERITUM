import {NextRequest} from "next/server";
import {randomUUID} from "node:crypto";
import {reviewFieldsSchema} from "@/lib/schemas";
import {requestIp,publicToken,sameOrigin} from "@/lib/security";
import {codeSession} from "@/lib/sessions";
import {allowIp} from "@/lib/rate-limit";
import {db} from "@/lib/supabase";
import {extractDocument} from "@/lib/document-extraction";
import {analyzeWithLLM} from "@/lib/llm";
import {roles} from "@/lib/roles";
import {scoreReview} from "@/lib/rubric";
import {containsPromptInjection} from "@/lib/prompt-injection";
import {contentHash} from "@/lib/report-utils";

export const runtime="nodejs";
export const maxDuration=60;
const messages:Record<string,string>={
 SCANNED_PDF:"This PDF has little or no selectable text. ATS systems may not read it either. Export a text-based PDF from Word or Google Docs, then retry.",DOCX_TOO_COMPLEX:"This DOCX contains too much compressed document data to process safely. Please resave it as a standard DOCX or PDF and try again.",
 INVALID_JOB_TARGET:"Choose a target role or paste a job description before starting a job-specific review.",
 NOT_A_RESUME:"This file does not appear to contain a resume. Please choose a resume and try again.",UNSUPPORTED_FILE:"Please export your resume as a PDF or DOCX file.",INVALID_FILE:"The file could not be read. Please export a new PDF or DOCX and try again.",FILE_TOO_LARGE:"The file is larger than 4 MB. Please choose a smaller file.",TOO_MANY_PAGES:"The PDF has more than 6 pages. Please shorten it and try again.",PDF_ENCRYPTED_OR_INVALID:"This PDF is password-protected or damaged. Please export a new, unlocked PDF.",LIVE_AI_NOT_CONFIGURED:"Live AI analysis is awaiting configuration. Your code has not been used. Please try again later.",LLM_CONFIGURATION_INVALID:"A configured analysis provider is missing a required setting. Your code has not been used. Please contact support.",LLM_PROVIDER_ERROR:"The analysis provider is temporarily unavailable. Your code has not been used. Please try again.",LLM_INVALID_OUTPUT:"We could not validate the analysis response. Your code has not been used. Please try again.",RATE_LIMIT:"Please try again later.",LOCKED:"A review is already in progress for this code. Wait a few minutes before retrying.",NO_SESSION:"Enter a valid access code before starting a review."
};
function publicError(error:unknown){const message=error instanceof Error?error.message:"";return messages[message]||"We could not complete the review. Your code has not been used. Please try again."}
export async function POST(req:NextRequest){
 if(!sameOrigin(req))return Response.json({error:"Request could not be verified."},{status:403});
 if(!(req.headers.get("content-type")||"").toLowerCase().includes("multipart/form-data"))return Response.json({error:"Invalid request."},{status:415});
 const declaredSize=Number(req.headers.get("content-length")||0);if(declaredSize>4.5*1024*1024)return Response.json({error:"The upload is larger than the 4 MB file limit."},{status:413});
 const encoder=new TextEncoder();
 const stream=new ReadableStream<Uint8Array>({start(controller){const send=(value:unknown)=>{try{controller.enqueue(encoder.encode(JSON.stringify(value)+"\n"))}catch{}};void run(req,send).then(()=>{try{controller.close()}catch{}}).catch(()=>{send({error:"We could not complete the review. Your code has not been used. Please try again."});try{controller.close()}catch{}})}});
 return new Response(stream,{headers:{"content-type":"application/x-ndjson; charset=utf-8","cache-control":"no-store, no-transform","x-content-type-options":"nosniff"}});
}
async function limitedFormData(req:Request){
 const reader=req.body?.getReader();if(!reader)return new FormData();
 const chunks:Uint8Array[]=[];let total=0;const max=4.5*1024*1024;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>max){await reader.cancel();throw new Error("FILE_TOO_LARGE")}chunks.push(value)}}finally{reader.releaseLock()}
 const headers=new Headers(req.headers);headers.delete("content-length");
 const body=new Uint8Array(total);let offset=0;for(const chunk of chunks){body.set(chunk,offset);offset+=chunk.byteLength}
 const exactBuffer=body.buffer.slice(body.byteOffset,body.byteOffset+body.byteLength) as ArrayBuffer;
 return new Request(req.url,{method:"POST",headers,body:new Blob([exactBuffer])}).formData();
}
async function run(req:NextRequest,send:(value:unknown)=>void){
 let codeId:string|null=null,locked=false,processingToken:string|null=null;
 try{
  if(!await allowIp(requestIp(req),"review",5,3600))throw new Error("RATE_LIMIT");
  codeId=await codeSession();if(!codeId)throw new Error("NO_SESSION");
  const form=await limitedFormData(req);
  const parsedFields=reviewFieldsSchema.safeParse({mode:form.get("mode"),level:form.get("level"),region:form.get("region"),targetRole:form.get("targetRole"),jobDescription:form.get("jobDescription"),website:form.get("website")});
  if(!parsedFields.success||parsedFields.data.website)throw new Error("Invalid fields");
  if(parsedFields.data.mode==="job"&&!parsedFields.data.targetRole&&!parsedFields.data.jobDescription.trim())throw new Error("INVALID_JOB_TARGET");
  const fields=parsedFields.data,file=form.get("resume");
  if(!(file instanceof File)||file.size===0)throw new Error("UNSUPPORTED_FILE");if(file.size>4*1024*1024)throw new Error("FILE_TOO_LARGE");
  const {data:code}=await db().from("codes").select("id,status,analyses_used,analyses_allowed,expires_at").eq("id",codeId).maybeSingle();
  if(!code||code.status!=="active"||code.analyses_used>=code.analyses_allowed)throw new Error("NO_SESSION");
  if(new Date(code.expires_at).getTime()<=Date.now())throw new Error("NO_SESSION");
  processingToken=randomUUID();
  const now=new Date(),stale=new Date(now.getTime()-5*60*1000).toISOString();
  const {data:lock,error:lockError}=await db().from("codes").update({processing_since:now.toISOString(),processing_token:processingToken}).eq("id",codeId).eq("status","active").gt("expires_at",now.toISOString()).lt("analyses_used",code.analyses_allowed).or(`processing_since.is.null,processing_since.lt.${stale}`).select("id").maybeSingle();
  if(lockError)throw new Error("Could not start analysis");if(!lock)throw new Error("LOCKED");locked=true;
  send({stage:"uploading",message:"Upload received securely."});send({stage:"reading",message:"Reading your file and checking its structure."});
  const extracted=await extractDocument(file);const health=extracted.health??await (async()=>{const {parseResume}=await import("@/lib/file-parser");return (await parseResume(file)).health})();if(extracted.text.trim().split(/\s+/).length<100)throw new Error("NOT_A_RESUME");
  send({stage:"checking",message:"Checking ATS readability and resume structure."});
  const rolePack=roles.find(role=>role.title===fields.targetRole);const jobDescription=fields.mode==="job"?fields.jobDescription.trim():"";
  const injection=containsPromptInjection(extracted.text)||containsPromptInjection(jobDescription);
  send({stage:"scoring",message:"Scoring the evidence against the review rubric."});
  send({stage:"feedback",message:"Writing your findings and practical next steps."});
  const ai=await analyzeWithLLM({text:extracted.text,mode:fields.mode,level:fields.level,region:fields.region,targetRole:fields.targetRole,jobDescription,rolePack,anchors:{outcomes:"0 absent, 2 acceptable, 4 specific demonstrated outcome",tools:"0 absent, 2 some specifics, 4 precise relevant methods",language:"0 frequent errors, 2 understandable, 4 polished and consistent",roleFit:"0 unrelated, 2 transferable overlap, 4 clear relevant alignment"}});
  if(!ai.isResume)throw new Error("NOT_A_RESUME");
  const description=jobDescription.toLocaleLowerCase();
  const fromDescription=(term:{term:string;aliases:string[]})=>description.includes(term.term.toLocaleLowerCase());
  const verifiedKeywords=jobDescription?{required:ai.requiredKeywords.filter(fromDescription).map((term)=>({...term,aliases:term.aliases.filter((alias)=>description.includes(alias.toLocaleLowerCase()))})),preferred:ai.preferredKeywords.filter(fromDescription).map((term)=>({...term,aliases:term.aliases.filter((alias)=>description.includes(alias.toLocaleLowerCase()))}))}:undefined;
  const result=scoreReview({text:extracted.text,mode:fields.mode,level:fields.level,region:fields.region,targetRole:fields.mode==="job"?(fields.targetRole||"Job description"):"General review",rolePack,jobKeywords:verifiedKeywords,ai,file:health,injection:injection||ai.injectionAttempt});
  const token=publicToken();const report={...result,level:fields.level,region:fields.region,fileHealth:health,createdAt:new Date().toISOString()};
  const dailyCap=Number(process.env.DAILY_REVIEW_CAP||100);if(!Number.isSafeInteger(dailyCap)||dailyCap<1||dailyCap>100000)throw new Error("SERVER_CONFIGURATION");
  const {data:reportId,error}=await db().rpc("complete_review",{p_code_id:codeId,p_processing_token:processingToken,p_daily_cap:dailyCap,p_public_token:token,p_mode:fields.mode,p_level:fields.level,p_region:fields.region,p_target_role:fields.mode==="job"?(jobDescription?"Job description":fields.targetRole):null,p_score:result.score,p_band:result.band,p_content_hash:contentHash(report),p_result:report});
  if(error?.message?.includes("daily_review_capacity"))throw new Error("RATE_LIMIT");if(error||!reportId)throw new Error("Could not save report");locked=false;send({done:true,reportToken:token});
 }catch(error){send({error:publicError(error)});}finally{if(locked&&codeId&&processingToken)try{await db().from("codes").update({processing_since:null,processing_token:null}).eq("id",codeId).eq("processing_token",processingToken)}catch{/* preserve the original response */}}
}
