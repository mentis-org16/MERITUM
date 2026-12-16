import type { NextConfig } from "next";
const devRelaxations=process.env.NODE_ENV==="development"?" 'unsafe-eval'":"";
const csp=["default-src 'self'","base-uri 'self'","form-action 'self'","frame-ancestors 'none'","object-src 'none'","img-src 'self' data:","font-src 'self' data:","style-src 'self' 'unsafe-inline'",`script-src 'self' 'unsafe-inline'${devRelaxations}`,"connect-src 'self' https://generativelanguage.googleapis.com https://api.groq.com https://openrouter.ai"].join("; ");
const nextConfig:NextConfig={poweredByHeader:false,async headers(){return [{source:"/:path*",headers:[{key:"Content-Security-Policy",value:csp},{key:"X-Content-Type-Options",value:"nosniff"},{key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},{key:"X-Frame-Options",value:"DENY"},{key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"},{key:"Strict-Transport-Security",value:"max-age=63072000; includeSubDomains; preload"}]}]}};
export default nextConfig;
