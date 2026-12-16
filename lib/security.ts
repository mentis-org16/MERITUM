import "@/lib/server-only";
import {createHash,randomBytes,randomInt,timingSafeEqual} from "node:crypto";import {isIP} from "node:net";import type {NextRequest} from "next/server";
export const sha256=(value:string)=>createHash("sha256").update(value).digest("hex");
export function safeEqual(a:string,b:string){const aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length&&timingSafeEqual(aa,bb)}
export function normalizeCode(code:string){return code.toUpperCase().replace(/[\s-]/g,"")}
const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function generateCode(){let raw="";for(let i=0;i<10;i++)raw+=alphabet[randomInt(alphabet.length)];return raw.slice(0,5)+"-"+raw.slice(5)}
export function codeHash(code:string){const pepper=process.env.CODE_PEPPER?.trim();if(!pepper||pepper.length<32)throw new Error("CODE_PEPPER is not configured securely");return sha256(pepper+normalizeCode(code))}
export function publicToken(){return randomBytes(32).toString("base64url")}
export function requestIp(req:NextRequest):string|null{
  // Vercel replaces x-real-ip at its edge. Never trust the client-controlled
  // leftmost x-forwarded-for value when a trusted edge address is available.
  const edgeIp=req.headers.get("x-real-ip")?.trim();
  if(edgeIp&&isIpAddress(edgeIp))return edgeIp;
  // Never merge clients into a shared "unknown" bucket. Callers reject
  // rate-limited requests when the trusted platform header is absent.
  return null;
}
function isIpAddress(value:string){return isIP(value)!==0}
export function ipKey(ip:string,action:string){const pepper=process.env.IP_PEPPER?.trim();if(!pepper||pepper.length<32)throw new Error("IP_PEPPER is not configured securely");return sha256(pepper+ip+action)}
export function sameOrigin(req:Request){const origin=req.headers.get("origin"),host=req.headers.get("host");if(!origin||!host)return false;try{const u=new URL(origin);return u.host.toLowerCase()===host.toLowerCase()&&(u.protocol==="https:"||u.hostname==="localhost"||u.hostname==="127.0.0.1")}catch{return false}}
export function assertSameOrigin(req:Request){if(!sameOrigin(req))throw new Error("ORIGIN_REJECTED")}
export function honeypot(value:string|undefined){return !value?.trim()}
