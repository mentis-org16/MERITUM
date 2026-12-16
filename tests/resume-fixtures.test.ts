import { readFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { extractDocument } from "@/lib/document-extraction";

describe("seven synthetic CV fixtures", () => {
  const directory = new URL("../test_resumes/", import.meta.url);
  it.skipIf(!existsSync(fileURLToPath(directory)))("processes every supplied PDF through the existing parser", async () => {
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
    for (const outcome of outcomes) {
      expect(outcome.processed, `${outcome.fixture}: ${outcome.failure || "not processed"}`).toBe(true);
      expect(outcome.usable, outcome.fixture).toBe(true);
    }
  });
});
