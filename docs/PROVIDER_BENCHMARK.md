# Free-tier provider configuration and smoke test

This document records configuration only. The former multi-provider/seven-resume comparison was cancelled and its harness has been removed. No provider comparison or ranking was run.

## Selected configuration

Production fallback order remains Gemini → Groq → OpenRouter.

| Provider | Model | Free-tier evidence | Local status |
|---|---|---|---|
| Gemini | `gemini-3.5-flash-lite` | Google developer forum staff state no shutdown date is announced; account/project rate-limit eligibility still varies. | Not verified by a successful API call. Existing local legacy Gemini key mapping is supported; network/provider requests previously failed. |
| Groq | `qwen/qwen3.8-27b` | Groq's official free-plan rate-limit table lists 10 RPM, 100 RPD, 8K TPM, 200K TPD; model supports JSON/JSON Schema. | Blocked: no local `GROQ_API_KEY`. Set `GROQ_FREE_TIER_CONFIRMED=true` only for an account confirmed to remain on Free. |
| OpenRouter | `google/gemma-4-26b-a4b-it-20260403:free` | Official model page lists $0 input/output and JSON structured output. App rejects any OpenRouter model not ending in `:free`. | Key configured locally but not called; no isolated database available for end-to-end smoke test. |

Gemini and Groq require explicit `*_FREE_TIER_CONFIRMED=true` operator confirmation so a paid account cannot be enabled accidentally. Confirm free-tier status in each provider console and do not attach billing/payment or upgrade the account. Provider credentials, free quota and model access remain account-specific. OpenRouter's `:free` suffix is enforced in code. Models remain environment-configurable.

## Smoke-test outcome

**Not run; no successful smoke test is claimed.** A real review needs an isolated Supabase project, test-only access code, provider free quota and outbound API network access. The connected Supabase account exposed only `meritum-production`; that database was not queried or modified. The local environment lacked Groq credentials; OpenRouter and Gemini were not called to avoid attaching a provider call to an unisolated customer workflow. Network access from the prior local attempt was unavailable.

Recommended test sequence after staging is provisioned: apply migrations 001–004, add a test-only code, point local app to that staging project, set only confirmed-free provider variables, submit one synthetic resume, open and refresh the report, then confirm failures preserve allowance and release processing locks. Never use a production code for this test.

## Official model references

- Gemini model availability and free-tier caveat: [Google AI Developers forum](https://discuss.ai.google.dev/t/how-long-will-gemini-3-5-flash-lite-stay-on-the-free-tier/212376)
- Groq free plan limits: [Groq rate limits](https://console.groq.com/docs/rate-limits)
- Groq JSON schema capability: [Groq structured outputs](https://console.groq.com/docs/structured-outputs)
- OpenRouter free model price and structured output: [Gemma 4 26B A4B free model](https://openrouter.ai/google/gemma-4-26b-a4b-it-20260403%3Afree)
