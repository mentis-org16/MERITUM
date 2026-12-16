import "@/lib/server-only";
import { getLLMConfiguration } from "@/lib/llm";

function validSecret(name:string,minLength:number){
  const value=process.env[name]?.trim()||"";
  return value.length>=minLength&&!/^(?:replace-me|changeme|your[-_].*)$/i.test(value);
}

export function serverConfigurationStatus(){
  let validSupabase=false;
  try{const url=new URL(process.env.SUPABASE_URL||"");validSupabase=url.protocol==="https:"&&Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim())}catch{validSupabase=false}
  const auth=validSecret("SESSION_SECRET",32)&&validSecret("CODE_PEPPER",32)&&validSecret("IP_PEPPER",32)&&validSecret("ADMIN_PASSWORD",16);
  const cron=validSecret("CRON_SECRET",32);
  return {database:validSupabase,llm:getLLMConfiguration().configured,auth,cron};
}

export function requiredSecret(name:string,minLength:number){
  if(!validSecret(name,minLength))throw new Error(`${name} is not configured securely`);
  return process.env[name]!.trim();
}
