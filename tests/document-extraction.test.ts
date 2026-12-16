import { readFile } from "node:fs/promises";
import { describe, expect, it, vi } from "vitest";
import { extractDocument, normalizeExtraction, nutrientAdapter, word2mdAdapter, type ProviderCall } from "@/lib/document-extraction";

const resume = `# Resume\n\n## Summary\nExperienced software engineer with over ten years building reliable systems for teams and customers.\n\n## Experience\nSenior Engineer at Example Company from 2020 to 2025. Designed dependable services, mentored a team, and improved deployment workflows.\n\n## Education\nBachelor of Science in Computer Science.\n\n## Skills\nTypeScript, testing, cloud systems, databases, communication, technical leadership. ${"Reliable delivery, clear documentation, and collaborative problem solving. ".repeat(12)}`;
async function fixtureFile() {
  const bytes = await readFile(new URL("../tests/fixtures/strong.pdf", import.meta.url));
  return new File([Uint8Array.from(bytes)], "synthetic-resume.pdf", { type: "application/pdf" });
}
const env = (values: Record<string, string | undefined>) => {
  for (const [key, value] of Object.entries(values)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
};
const enabled = () => env({ NODE_ENV: "test", DOCUMENT_EXTERNAL_EXTRACTION_ENABLED: "true", WORD2MD_ENABLED: "true", WORD2MD_API_KEY: "test-only-key", NUTRIENT_ENABLED: "true", NUTRIENT_API_KEY: "test-only-key" });

describe("document extraction adapters", () => {
  it("normalizes successful Word2MD and Nutrient mock responses into the same shape", () => {
    const word = normalizeExtraction(resume.replace(/\n/g, "\r\n"), "word2md");
    const nutrient = normalizeExtraction(resume, "nutrient");
    expect(word.text).toBe(nutrient.text);
    expect(word.markdown).toBe(word.text);
    expect(word.structuredData).toEqual(nutrient.structuredData);
    expect(word.structuredData.experience).toEqual(expect.arrayContaining([expect.stringContaining("Senior Engineer")]));
    expect(word.structuredData.professionalSummary).toContain("Experienced software engineer");
    expect(word.documentId).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it("accepts a successful mocked Word2MD response and records its extraction path", async () => {
    enabled();
    const call = vi.fn<ProviderCall>().mockResolvedValue({ markdown: resume });
    const result = await extractDocument(await fixtureFile(), { providers: { word2md: call } });
    expect(result.provider).toBe("word2md");
    expect(result.fallbackUsed).toBe(false);
    expect(result.text).toBe(resume.trimEnd());
    expect(call).toHaveBeenCalledOnce();
  });

  it.each([
    ["HTTP failure", async () => { throw new Error("HTTP 503"); }],
    ["timeout", async (_file: File, signal: AbortSignal) => { await new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve(), { once: true })); throw new Error("aborted"); }],
    ["malformed response", async () => ({ text: resume })],
    ["empty output", async () => ({ markdown: "" })],
    ["incomplete extraction", async () => ({ markdown: "short" })],
    ["authentication failure", async () => { throw new Error("PROVIDER_AUTH_ERROR"); }],
  ] as const)("falls back to the existing parser after Word2MD %s", async (_name, response) => {
    enabled();
    const result = await extractDocument(await fixtureFile(), { providers: { word2md: response as ProviderCall }, timeoutMs: 5 });
    expect(result.provider).toBe("existing");
    expect(result.fallbackUsed).toBe(true);
    expect(result.text).toContain("Amina Rahman");
  });

  it("does not call Word2MD without global, provider, and credential configuration", async () => {
    env({ NODE_ENV: "test", DOCUMENT_EXTERNAL_EXTRACTION_ENABLED: "true", WORD2MD_ENABLED: "true", WORD2MD_API_KEY: undefined });
    const call = vi.fn<ProviderCall>().mockResolvedValue(resume);
    const result = await extractDocument(await fixtureFile(), { providers: { word2md: call } });
    expect(call).not.toHaveBeenCalled();
    expect(result.provider).toBe("existing");
    expect(result.fallbackUsed).toBe(false);
  });

  it("does not call any external provider in production even if every gate is enabled", async () => {
    enabled(); env({ NODE_ENV: "production" });
    const word = vi.fn<ProviderCall>().mockResolvedValue(resume);
    const nutrient = vi.fn<ProviderCall>().mockResolvedValue(resume);
    const result = await extractDocument(await fixtureFile(), { providers: { word2md: word, nutrient }, allowExternal: true });
    expect(word).not.toHaveBeenCalled();
    expect(nutrient).not.toHaveBeenCalled();
    expect(result.provider).toBe("existing");
  });

  it("keeps Nutrient out of every fallback chain and fails its adapter closed", async () => {
    enabled();
    const nutrient = vi.fn<ProviderCall>().mockResolvedValue(resume);
    const result = await extractDocument(await fixtureFile(), { providers: { nutrient }, allowExternal: true });
    expect(nutrient).not.toHaveBeenCalled();
    expect(result.provider).toBe("existing");
    await expect(nutrientAdapter(await fixtureFile(), new AbortController().signal)).rejects.toThrow("NUTRIENT_PRODUCTION_BLOCKED");
  });

  it("keeps unverified provider adapters from making live calls", async () => {
    await expect(word2mdAdapter(await fixtureFile(), new AbortController().signal)).rejects.toThrow("WORD2MD_UNVERIFIED");
    await expect(nutrientAdapter(await fixtureFile(), new AbortController().signal)).rejects.toThrow("NUTRIENT_PRODUCTION_BLOCKED");
  });

  it("rejects unusable normalized responses and keeps normalized output bounded", () => {
    expect(() => normalizeExtraction("", "word2md")).toThrow("EXTRACTION_INCOMPLETE");
    expect(() => normalizeExtraction("failed: unavailable", "nutrient")).toThrow("EXTRACTION_INCOMPLETE");
    expect(() => normalizeExtraction(Array(90).fill("usableword").join(" "), "word2md")).toThrow("EXTRACTION_INCOMPLETE");
    const normalized = normalizeExtraction(`${resume}\n\n\n`, "existing");
    expect(normalized.markdown).not.toMatch(/\n{3}/);
    expect(normalized.markdown).toBe(normalized.text);
    expect(() => normalizeExtraction(`${resume}${" extra".repeat(3000)}`, "existing")).not.toThrow();
    expect(normalizeExtraction(`${resume}${" extra".repeat(3000)}`, "existing").text.length).toBe(12000);
  });

  it("keeps provider credentials server-only and file processing memory-only", async () => {
    const route = await readFile(new URL("../app/api/review/route.ts", import.meta.url), "utf8");
    const adapter = await readFile(new URL("../lib/document-extraction.ts", import.meta.url), "utf8");
    const parser = await readFile(new URL("../lib/file-parser.ts", import.meta.url), "utf8");
    expect(route).toContain("req.formData()");
    expect(route).toContain("extractDocument(file)");
    expect(route).not.toMatch(/writeFile|createWriteStream|createReadStream/i);
    expect(parser).toContain("file.arrayBuffer()");
    expect(parser).not.toMatch(/writeFile|createWriteStream|createReadStream/i);
    expect(adapter).toContain("process.env[`${prefix}_API_KEY`]");
    expect(adapter).not.toMatch(/NEXT_PUBLIC_[A-Z0-9_]*(?:WORD2MD|NUTRIENT)/);
    expect(route).not.toMatch(/WORD2MD_API_KEY|NUTRIENT_API_KEY/);
  });
});
