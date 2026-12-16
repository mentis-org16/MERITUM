import { createHash } from "node:crypto";
import type { ReviewReport } from "@/lib/rubric";
type StoredReviewReport = ReviewReport & { level: string; region: string; createdAt: string; fileHealth: { type: "pdf" | "docx"; pages: number; columns: number; tables: boolean; textBoxes: boolean; graphics: boolean; images: boolean; words: number; wordsPerPage: number; fonts: string[] } };

export function verifyEvidence(evidence: string, text: string) {
  const norm = (s: string) => s.toLocaleLowerCase().replace(/\s+/g, " ").trim();
  return Boolean(norm(evidence)) && norm(text).includes(norm(evidence));
}

export function contentHash(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

export function reportSafe(value: unknown, displayedScore?: number): StoredReviewReport | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  if (!Number.isInteger(row.score) || Number(row.score) < 0 || Number(row.score) > 100) return null;
  if (!Array.isArray(row.findings) || !Array.isArray(row.categories) || typeof row.mode !== "string" || !["general", "job"].includes(row.mode)) return null;
  const findings = row.findings.filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object" && !Array.isArray(x));
  if (findings.length !== row.findings.length || findings.some((x) => typeof x.evidence !== "string" || typeof x.label !== "string")) return null;
  const categories = row.categories.filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object" && !Array.isArray(x));
  if (!categories.length || categories.length !== row.categories.length || categories.some((x) => typeof x.label !== "string" || !Number.isFinite(x.points) || !Number.isFinite(x.maxPoints) || Number(x.points)<0 || Number(x.maxPoints)<0 || Number(x.points)>Number(x.maxPoints))) return null;
  const health = row.fileHealth && typeof row.fileHealth === "object" ? row.fileHealth as Record<string, unknown> : {};
  const score = displayedScore??Number(row.score);
  if(!Number.isInteger(score)||score<0||score>100)return null;
  const totalPoints=categories.reduce((sum,item)=>sum+Number(item.points),0),totalMax=categories.reduce((sum,item)=>sum+Number(item.maxPoints),0),difference=score-totalPoints;
  if(Math.abs(totalMax-100)>0.01)return null;
  let remainder=difference;
  for(const category of [...categories].reverse()){
    if(remainder===0)break;
    const capacity=remainder>0?Number(category.maxPoints)-Number(category.points):Number(category.points);
    const change=Math.sign(remainder)*Math.min(Math.abs(remainder),capacity);
    category.points=Number(category.points)+change;remainder-=change;
  }
  if(remainder!==0)return null;
  return {
    score,
    band: typeof row.band === "string" ? row.band : score >= 80 ? "Strong" : score >= 70 ? "Good, not ready yet" : score >= 50 ? "Fair" : "Needs major work",
    confidence: ["high", "medium", "low"].includes(String(row.confidence)) ? row.confidence as ReviewReport["confidence"] : "low",
    summary: typeof row.summary === "string" ? row.summary.slice(0, 1200) : "Your review is available. See the category breakdown and findings below.",
    categories: categories as unknown as ReviewReport["categories"],
    findings: findings as unknown as ReviewReport["findings"],
    rewrites: Array.isArray(row.rewrites) ? row.rewrites.filter((x) => x && typeof x === "object" && typeof (x as Record<string, unknown>).original === "string" && typeof (x as Record<string, unknown>).improved === "string") as ReviewReport["rewrites"] : [],
    keywords: row.keywords && typeof row.keywords === "object" ? row.keywords as ReviewReport["keywords"] : undefined,
    ats: Array.isArray(row.ats) ? row.ats.filter((x): x is string => typeof x === "string") : [],
    mode: row.mode as ReviewReport["mode"],
    role: typeof row.role === "string" ? row.role : "General review",
    level: typeof row.level === "string" ? row.level : "Experience level unavailable",
    region: typeof row.region === "string" ? row.region : "Region unavailable",
    createdAt: typeof row.createdAt === "string" ? row.createdAt : "",
    fileHealth: { type: health.type === "docx" ? "docx" : "pdf", pages: Number.isFinite(health.pages) ? Number(health.pages) : 0, columns: Number.isFinite(health.columns) ? Number(health.columns) : 0, tables: Boolean(health.tables), textBoxes: Boolean(health.textBoxes), graphics: Boolean(health.graphics), images: Boolean(health.images), words: Number.isFinite(health.words) ? Number(health.words) : 0, wordsPerPage: Number.isFinite(health.wordsPerPage) ? Number(health.wordsPerPage) : 0, fonts: Array.isArray(health.fonts) ? health.fonts.filter((x): x is string => typeof x === "string") : [] },
  };
}
