import {db} from "@/lib/supabase";import {ipKey} from "@/lib/security";
export async function allowIp(ip:string|null,action:string,limit:number,seconds:number){if(!ip)return false;const {data,error}=await db().rpc("rate_limit_allow",{p_key:ipKey(ip,action),p_limit:limit,p_window_seconds:seconds});if(error)throw new Error("Rate limit unavailable");return data===true}
