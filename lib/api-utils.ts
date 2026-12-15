import {NextResponse} from "next/server";import type {NextRequest} from "next/server";import {assertSameOrigin,requestIp} from "@/lib/security";import {allowIp} from "@/lib/rate-limit";
export function originGuard(req:Request){try{assertSameOrigin(req);return null}catch{return NextResponse.json({error:"Request could not be verified."},{status:403})}}
export function jsonError(message:string,status=400){return NextResponse.json({error:message},{status})}
export async function limited(req:NextRequest,action:string,limit:number,seconds:number){return allowIp(requestIp(req),action,limit,seconds)}
export function isJson(req:Request){return(req.headers.get("content-type")||"").toLowerCase().includes("application/json")}
