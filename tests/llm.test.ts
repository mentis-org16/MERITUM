import { afterEach, describe, expect, it, vi } from "vitest";
import { analyzeWithLLM, getLLMConfiguration } from "@/lib/llm";

const result = {
  isResume: true,
  injectionAttempt: false,
  summary: "The synthetic resume includes relevant experience and practical skills.",
  ratings: {
    outcomes: { score: 2, reason: "Some outcomes are described." },
    tools: { score: 2, reason: "Some tools are named." },
    language: { score: 3, reason: "The language is clear." },
    roleFit: { score: 2, reason: "Some related experience is present." },
  },
  requiredKeywords: [],
  preferredKeywords: [],
  findings: [],
  rewrites: [],
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("LLM configuration and Gemini adapter", () => {
  it("uses the supported Gemini default and reports missing credentials", () => {
    vi.stubEnv("LLM_PROVIDER", "gemini");
    vi.stubEnv("LLM_MODEL", "");
    vi.stubEnv("LLM_API_KEY", "");

    expect(getLLMConfiguration()).toEqual({
      configured: false,
      provider: "gemini",
      model: "gemini-3.5-flash-lite",
    });
  });

  it("rejects an unsupported provider in health configuration", () => {
    vi.stubEnv("LLM_PROVIDER", "groq");
    vi.stubEnv("LLM_MODEL", "some-model");
    vi.stubEnv("LLM_API_KEY", "present-but-unsupported");

    expect(getLLMConfiguration().configured).toBe(false);
  });

  it("sends Gemini credentials in a header and parses its structured response", async () => {
    vi.stubEnv("LLM_PROVIDER", "gemini");
    vi.stubEnv("LLM_MODEL", "gemini-3.5-flash-lite");
    vi.stubEnv("LLM_API_KEY", "synthetic-test-key");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify(result) }] } }],
    }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    const parsed = await analyzeWithLLM({
      text: "Synthetic resume with education, experience, and skills.",
      mode: "general",
      level: "3 to 8 years",
      region: "Pakistan",
      targetRole: "",
      jobDescription: "",
      rolePack: null,
      anchors: null,
    });

    expect(parsed).toEqual(result);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent");
    expect(new Headers(init?.headers).get("x-goog-api-key")).toBe("synthetic-test-key");
    expect(String(url)).not.toContain("key=");
    expect(JSON.parse(String(init?.body)).generationConfig).toEqual({
      responseMimeType: "application/json",
      maxOutputTokens: 5000,
    });
  });

  it("logs only the provider and HTTP status when upstream rejects a request", async () => {
    vi.stubEnv("LLM_PROVIDER", "gemini");
    vi.stubEnv("LLM_MODEL", "gemini-3.5-flash-lite");
    vi.stubEnv("LLM_API_KEY", "synthetic-secret-key");
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockResolvedValue(new Response("private upstream details", { status: 403 })));
    const warning = vi.spyOn(console, "warn").mockImplementation(() => {});

    await expect(analyzeWithLLM({
      text: "Synthetic resume with education, experience, and skills.",
      mode: "general",
      level: "3 to 8 years",
      region: "Pakistan",
      targetRole: "",
      jobDescription: "",
      rolePack: null,
      anchors: null,
    })).rejects.toThrow("LLM_PROVIDER_ERROR");

    expect(warning).toHaveBeenCalledExactlyOnceWith("[llm] Provider request failed", {
      provider: "gemini",
      status: 403,
    });
    expect(JSON.stringify(warning.mock.calls)).not.toContain("synthetic-secret-key");
    expect(JSON.stringify(warning.mock.calls)).not.toContain("private upstream details");
  });

  it("retries one transient Gemini 503 and parses the successful response", async () => {
    vi.stubEnv("LLM_PROVIDER", "gemini");
    vi.stubEnv("LLM_MODEL", "gemini-3.5-flash-lite");
    vi.stubEnv("LLM_API_KEY", "synthetic-test-key");
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: JSON.stringify(result) }] } }],
      }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "warn").mockImplementation(() => {});

    const parsed = await analyzeWithLLM({
      text: "Synthetic resume with education, experience, and skills.",
      mode: "general",
      level: "3 to 8 years",
      region: "Pakistan",
      targetRole: "",
      jobDescription: "",
      rolePack: null,
      anchors: null,
    });

    expect(parsed).toEqual(result);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
