import { z } from "zod";

export const modeSchema = z.enum(["general", "job"]);
export const levelSchema = z.enum(["Student or fresher", "1 to 3 years", "3 to 8 years", "8+ years"]);
export const regionSchema = z.enum(["Pakistan", "Middle East", "UK/Europe", "US/Canada", "Remote international"]);
export const requestSchema = z.object({
  type: z.enum(["code", "rebuild"]),
  name: z.string().trim().max(100).optional().default(""),
  whatsapp: z.string().trim().max(30).optional().default(""),
  reportToken: z.string().max(100).optional(),
  note: z.string().trim().max(500).optional().default(""),
  website: z.string().max(200).optional().default(""),
}).superRefine((input, context) => {
  if (input.type === "code" && !input.name) context.addIssue({ code: "custom", path: ["name"], message: "Name is required." });
});
export const codeInputSchema = z.object({ code: z.string().min(5).max(20) });
export const adminLoginSchema = z.object({ password: z.string().min(1).max(256), website: z.string().max(200).optional().default("") });
export const reviewFieldsSchema = z.object({ mode: modeSchema, level: levelSchema, region: regionSchema, targetRole: z.string().max(80).nullish().transform((value) => value ?? ""), jobDescription: z.string().max(6000).nullish().transform((value) => value ?? ""), website: z.string().max(200).optional().default("") });
export const llmKeywordSchema = z.object({ term: z.string().trim().min(1).max(80), aliases: z.array(z.string().trim().min(1).max(80)).max(12) });
export const llmResultSchema = z.object({ isResume: z.boolean(), injectionAttempt: z.boolean(), summary: z.string().min(10).max(800), ratings: z.object({ outcomes: z.object({ score: z.number().int().min(0).max(4), reason: z.string().max(500) }), tools: z.object({ score: z.number().int().min(0).max(4), reason: z.string().max(500) }), language: z.object({ score: z.number().int().min(0).max(4), reason: z.string().max(500) }), roleFit: z.object({ score: z.number().int().min(0).max(4), reason: z.string().max(500) }) }), requiredKeywords: z.array(llmKeywordSchema).max(40), preferredKeywords: z.array(llmKeywordSchema).max(40), findings: z.array(z.object({ category: z.string().max(100), severity: z.enum(["critical", "important", "minor"]), evidence: z.string().min(1).max(300), whyItMatters: z.string().max(500), howToFix: z.string().max(700) })).max(30), rewrites: z.array(z.object({ original: z.string().min(1).max(500), improved: z.string().min(1).max(700), why: z.string().max(400) })).max(5) });
export type LLMResult = z.infer<typeof llmResultSchema>;
