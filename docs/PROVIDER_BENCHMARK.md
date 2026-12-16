# Seven-resume provider benchmark

This report contains aggregate QA signals only; no resume text, quotes, credentials or provider response bodies are written.

The three providers receive the same extracted PDF text, level, region, review mode and rubric anchors. Provider order is deliberately bypassed only by this benchmark harness; production order remains Gemini → Groq → OpenRouter.

Cost is estimated only when a verified blended rate is supplied as `GEMINI_USD_PER_MILLION_TOKENS`, `GROQ_USD_PER_MILLION_TOKENS`, or `OPENROUTER_USD_PER_MILLION_TOKENS`; otherwise it is unavailable. Recommendation quality requires human review against source content and is not inferred from speed.

## gemini

- Availability: configured
- Completed: 0/7
- Mean latency of attempted calls: 15 ms
- Token usage: unavailable
- Evidence quote accuracy: n/a
- Unsupported rewrite-number cases: 0
- Estimated cost: unavailable without a verified blended token rate
- Recommendation quality: manual comparison required

## groq

- Availability: blocked: credentials/model missing
- Completed: 0/7
- Mean latency of attempted calls: n/a
- Token usage: unavailable
- Evidence quote accuracy: n/a
- Unsupported rewrite-number cases: 0
- Estimated cost: unavailable without a verified blended token rate
- Recommendation quality: manual comparison required

## openrouter

- Availability: blocked: credentials/model missing
- Completed: 0/7
- Mean latency of attempted calls: n/a
- Token usage: unavailable
- Evidence quote accuracy: n/a
- Unsupported rewrite-number cases: 0
- Estimated cost: unavailable without a verified blended token rate
- Recommendation quality: manual comparison required

## Per-resume run status

| Resume index | Provider | Status | Latency | Tokens | Schema | Verified evidence ratio | Unsupported rewrite numbers |
|---:|---|---|---:|---:|---|---:|---:|
| 1 | gemini | failed (network_error) | 52 | — | — | — | 0 |
| 2 | gemini | failed (network_error) | 11 | — | — | — | 0 |
| 3 | gemini | failed (network_error) | 8 | — | — | — | 0 |
| 4 | gemini | failed (network_error) | 9 | — | — | — | 0 |
| 5 | gemini | failed (network_error) | 8 | — | — | — | 0 |
| 6 | gemini | failed (network_error) | 8 | — | — | — | 0 |
| 7 | gemini | failed (network_error) | 7 | — | — | — | 0 |
| 1 | groq | blocked: provider key/model not configured | — | — | — | — | 0 |
| 2 | groq | blocked: provider key/model not configured | — | — | — | — | 0 |
| 3 | groq | blocked: provider key/model not configured | — | — | — | — | 0 |
| 4 | groq | blocked: provider key/model not configured | — | — | — | — | 0 |
| 5 | groq | blocked: provider key/model not configured | — | — | — | — | 0 |
| 6 | groq | blocked: provider key/model not configured | — | — | — | — | 0 |
| 7 | groq | blocked: provider key/model not configured | — | — | — | — | 0 |
| 1 | openrouter | blocked: provider key/model not configured | — | — | — | — | 0 |
| 2 | openrouter | blocked: provider key/model not configured | — | — | — | — | 0 |
| 3 | openrouter | blocked: provider key/model not configured | — | — | — | — | 0 |
| 4 | openrouter | blocked: provider key/model not configured | — | — | — | — | 0 |
| 5 | openrouter | blocked: provider key/model not configured | — | — | — | — | 0 |
| 6 | openrouter | blocked: provider key/model not configured | — | — | — | — | 0 |
| 7 | openrouter | blocked: provider key/model not configured | — | — | — | — | 0 |

No provider is recommended until all providers are available and recommendation quality, unsupported claims, token cost, and consistency have been reviewed against the actual synthetic resumes.