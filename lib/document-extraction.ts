import { z } from "zod";
import { parseResume } from "@/lib/file-parser";
import type { FileHealth } from "@/lib/file-parser";

const sections = z.object({
  personalInformation: z.record(z.string(), z.string()).default({}),
  professionalSummary: z.string().default(""),
  education: z.array(z.string()).default([]), experience: z.array(z.string()).default([]),
  skills: z.array(z.string()).default([]), projects: z.array(z.string()).default([]),
  certifications: z.array(z.string()).default([]), achievements: z.array(z.string()).default([]),
  languages: z.array(z.string()).default([]),
});
export const extractionSchema = z.object({
  documentId: z.string().uuid(), provider: z.enum(["word2md", "nutrient", "existing"]),
  markdown: z.string().min(1).max(12000), text: z.string().min(1).max(12000),
  structuredData: sections, pages: z.array(z.number().int().positive()).default([]),
  warnings: z.array(z.string()).default([]), confidence: z.number().min(0).max(1),
  processingTimeMs: z.number().nonnegative(), fallbackUsed: z.boolean(),
});
export type ExtractionResult = z.infer<typeof extractionSchema> & { health?: FileHealth };
export type ExtractionProvider = "word2md" | "nutrient";
export type ProviderCall = (file: File, signal: AbortSignal) => Promise<unknown>;

const sectionHeadings = /(?:^|\n)\s{0,3}#{0,3}\s*(?:experience|employment|education|skills|summary|profile|projects|certifications|languages|career history)\b/im;
const sectionPatterns: Record<string, RegExp> = {
  professionalSummary: /^(?:#{1,3}\s*)?(?:summary|profile|professional summary)\s*:?$/i,
  education: /^(?:#{1,3}\s*)?education\s*:?$/i,
  experience: /^(?:#{1,3}\s*)?(?:experience|employment|career history)\s*:?$/i,
  skills: /^(?:#{1,3}\s*)?skills\s*:?$/i,
  projects: /^(?:#{1,3}\s*)?projects\s*:?$/i,
  certifications: /^(?:#{1,3}\s*)?certifications?\s*:?$/i,
  achievements: /^(?:#{1,3}\s*)?achievements?\s*:?$/i,
  languages: /^(?:#{1,3}\s*)?languages\s*:?$/i,
};

/** Normalize provider Markdown into the same bounded shape for every adapter. */
export function normalizeExtraction(markdown: string, provider: ExtractionResult["provider"], started = Date.now(), fallbackUsed = false, id = crypto.randomUUID()): ExtractionResult {
  const normalizedMarkdown = markdown.replace(/\r\n?/g, "\n").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 12000);
  const lines = normalizedMarkdown.split("\n").map((line) => line.trim()).filter(Boolean);
  const structuredData: z.infer<typeof sections> = { personalInformation: {}, professionalSummary: "", education: [], experience: [], skills: [], projects: [], certifications: [], achievements: [], languages: [] };
  for (const [key, heading] of Object.entries(sectionPatterns)) {
    const index = lines.findIndex((line) => heading.test(line));
    if (index < 0) continue;
    const values: string[] = [];
    for (let i = index + 1; i < lines.length && !/^#{1,3}\s/.test(lines[i]) && !Object.values(sectionPatterns).some((pattern) => pattern.test(lines[i])); i++) values.push(lines[i]);
    const content = values.join(" ").slice(0, 2000);
    if (key === "professionalSummary") structuredData.professionalSummary = content;
    else if (key === "education") structuredData.education = content ? [content] : [];
    else if (key === "experience") structuredData.experience = content ? [content] : [];
    else if (key === "skills") structuredData.skills = content ? [content] : [];
    else if (key === "projects") structuredData.projects = content ? [content] : [];
    else if (key === "certifications") structuredData.certifications = content ? [content] : [];
    else if (key === "achievements") structuredData.achievements = content ? [content] : [];
    else if (key === "languages") structuredData.languages = content ? [content] : [];
  }
  const usable = normalizedMarkdown.length >= 80 && normalizedMarkdown.split(/\s+/).filter(Boolean).length >= 100 && /[a-z]{2}/i.test(normalizedMarkdown) && !/^\s*(error|failed|invalid)\b/i.test(normalizedMarkdown);
  if (!usable) throw new Error("EXTRACTION_INCOMPLETE");
  const hasHeadings = sectionHeadings.test(normalizedMarkdown);
  return extractionSchema.parse({
    documentId: id, provider, markdown: normalizedMarkdown, text: normalizedMarkdown,
    structuredData, pages: [], warnings: hasHeadings ? [] : ["Common CV section headings were not detected; review extraction completeness."],
    confidence: hasHeadings ? 0.85 : 0.58, processingTimeMs: Math.max(0, Date.now() - started), fallbackUsed,
  });
}

/**
 * Provider terms, endpoint, authentication and response format have not been
 * verified. This deliberately fails closed until a reviewed adapter is added.
 */
export const word2mdAdapter: ProviderCall = async () => { throw new Error("WORD2MD_UNVERIFIED"); };

/** Nutrient is excluded from the production path due to unresolved retention and billing terms. */
export const nutrientAdapter: ProviderCall = async () => { throw new Error("NUTRIENT_PRODUCTION_BLOCKED"); };

export async function extractDocument(file: File, options: { providers?: Partial<Record<ExtractionProvider, ProviderCall>>; timeoutMs?: number; allowExternal?: boolean } = {}): Promise<ExtractionResult> {
  const started = Date.now();
  const id = crypto.randomUUID();
  let fallbackUsed = false;
  const externalOptIn = options.allowExternal ?? process.env.DOCUMENT_EXTERNAL_EXTRACTION_ENABLED === "true";
  // No external extractor can process production applicant documents. Word2MD
  // remains injectable for isolated tests while its privacy/quota review is pending.
  if (externalOptIn && process.env.NODE_ENV !== "production") {
    for (const provider of ["word2md"] as const) {
      const prefix = provider.toUpperCase();
      if (process.env[`${prefix}_ENABLED`] !== "true" || !process.env[`${prefix}_API_KEY`]) continue;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? (Number(process.env.DOCUMENT_EXTRACTION_TIMEOUT_MS) || 8000));
      try {
        const raw = await (options.providers?.[provider] ?? word2mdAdapter)(file, controller.signal);
        const markdown = typeof raw === "string" ? raw : (raw as { markdown?: unknown } | null)?.markdown;
        if (typeof markdown !== "string") throw new Error("INVALID_PROVIDER_RESPONSE");
        return normalizeExtraction(markdown, provider, started, fallbackUsed, id);
      } catch {
        fallbackUsed = true;
      } finally { clearTimeout(timer); }
    }
  }
  const parsed = await parseResume(file);
  return { ...normalizeExtraction(`# Resume\n\n${parsed.text}`, "existing", started, fallbackUsed, id), health: parsed.health };
}
