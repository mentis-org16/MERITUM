import { readFile, readdir } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { extractDocument } from "@/lib/document-extraction";

describe("seven synthetic CV fixtures", () => {
  it("records parser path and normalized output usability for every supplied PDF", async () => {
    const directory = new URL("../test_resumes/", import.meta.url);
    const names = (await readdir(directory)).filter((name) => name.toLowerCase().endsWith(".pdf")).sort();
    expect(names).toHaveLength(7);
    const outcomes = [] as Array<{ fixture: string; processed: boolean; path: string; usable: boolean; failure?: string }>;
    for (const name of names) {
      try {
        const bytes = await readFile(new URL(encodeURIComponent(name), directory));
        const file = new File([Uint8Array.from(bytes)], name, { type: "application/pdf" });
        const result = await extractDocument(file, { allowExternal: false });
        outcomes.push({ fixture: name, processed: true, path: result.provider, usable: result.text.trim().length >= 80 && result.markdown === result.text });
      } catch (error) {
        outcomes.push({ fixture: name, processed: false, path: "existing", usable: false, failure: error instanceof Error ? error.message : "Unknown parser failure" });
      }
    }
    console.info("Synthetic CV fixture outcomes:", JSON.stringify(outcomes));
    expect(outcomes).toHaveLength(7);
    for (const outcome of outcomes) if (outcome.processed) expect(outcome.usable, outcome.fixture).toBe(true);
  });
});
