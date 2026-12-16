import {createHash,randomBytes,randomInt,timingSafeEqual} from "node:crypto";import type {NextRequest} from "next/server";
export const sha256=(value:string)=>createHash("sha256").update(value).digest("hex");
export function safeEqual(a:string,b:string){const aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length&&timingSafeEqual(aa,bb)}
export function normalizeCode(code:string){return code.toUpperCase().replace(/[\s-]/g,"")}
const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function generateCode(){let raw="";for(let i=0;i<10;i++)raw+=alphabet[randomInt(alphabet.length)];return raw.slice(0,5)+"-"+raw.slice(5)}
export function codeHash(code:string){const pepper=process.env.CODE_PEPPER;if(!pepper)throw new Error("CODE_PEPPER is not configured");return sha256(pepper+normalizeCode(code))}
export function publicToken(){return randomBytes(32).toString("base64url")}
export function requestIp(req:NextRequest){
  // Vercel replaces x-real-ip at its edge. Never trust the client-controlled
  // leftmost x-forwarded-for value when a trusted edge address is available.
  const edgeIp=req.headers.get("x-real-ip")?.trim();
  if(edgeIp&&isIpAddress(edgeIp))return edgeIp;
  // x-forwarded-for is client writable on many deployments unless a specific
  // trusted-proxy chain has been configured. Unknown is safer than spoofable.
  return "unknown";
}
function isIpAddress(value:string){return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(value)||/^[0-9a-f:]+$/i.test(value)&&value.includes(":")}
export function ipKey(ip:string,action:string){const pepper=process.env.IP_PEPPER;if(!pepper)throw new Error("IP_PEPPER is not configured");return sha256(pepper+ip+action)}
export function sameOrigin(req:Request){const origin=req.headers.get("origin"),host=req.headers.get("host");if(!origin||!host)return false;try{const u=new URL(origin);return u.host.toLowerCase()===host.toLowerCase()&&(u.protocol==="https:"||u.hostname==="localhost"||u.hostname==="127.0.0.1")}catch{return false}}
export function assertSameOrigin(req:Request){if(!sameOrigin(req))throw new Error("ORIGIN_REJECTED")}
export function honeypot(value:string|undefined){return !value?.trim()}
