# Seven-resume provider benchmark

This report contains aggregate QA signals only; no resume text, quotes, credentials or provider response bodies are written.

The three providers receive the same extracted PDF text, level, region, review mode and rubric anchors. Provider order is deliberately bypassed only by this benchmark harness; production order remains Gemini → Groq → OpenRouter.

Cost is estimated only when a verified blended rate is supplied as `GEMINI_USD_PER_MILLION_TOKENS`, `GROQ_USD_PER_MILLION_TOKENS`, or `OPENROUTER_USD_PER_MILLION_TOKENS`; otherwise it is unavailable. Recommendation quality requires human review against source content and is not inferred from speed.

## gemini

- Availability: configured
- Completed: 0/7
- Mean latency of attempted calls: 26 ms
- Token usage: unavailable
- Evidence quote accuracy: n/a
- Findings per resume: n/a
- Unsupported rewrite-number cases: 0
- Unsupported non-numeric claims and recommendation quality: manual review required
- Estimated cost: unavailable without a verified blended token rate

## groq

- Availability: blocked: credentials/model missing
- Completed: 0/7
- Mean latency of attempted calls: n/a
- Token usage: unavailable
- Evidence quote accuracy: n/a
- Findings per resume: n/a
- Unsupported rewrite-number cases: 0
- Unsupported non-numeric claims and recommendation quality: manual review required
- Estimated cost: unavailable without a verified blended token rate

## openrouter

- Availability: blocked: credentials/model missing
- Completed: 0/7
- Mean latency of attempted calls: n/a
- Token usage: unavailable
- Evidence quote accuracy: n/a
- Findings per resume: n/a
- Unsupported rewrite-number cases: 0
- Unsupported non-numeric claims and recommendation quality: manual review required
- Estimated cost: unavailable without a verified blended token rate

## Per-resume run status

| Resume index | Provider | Status | Latency | Tokens | Schema | Findings | Verified evidence ratio | Unsupported rewrite numbers |
|---:|---|---|---:|---:|---:|---:|---:|---:|
| 1 | gemini | failed (network_error) | 110 | — | — | — | — | 0 |
| 2 | gemini | failed (network_error) | 12 | — | — | — | — | 0 |
| 3 | gemini | failed (network_error) | 12 | — | — | — | — | 0 |
| 4 | gemini | failed (network_error) | 15 | — | — | — | — | 0 |
| 5 | gemini | failed (network_error) | 14 | — | — | — | — | 0 |
| 6 | gemini | failed (network_error) | 12 | — | — | — | — | 0 |
| 7 | gemini | failed (network_error) | 10 | — | — | — | — | 0 |
| 1 | groq | blocked: provider key/model not configured | — | — | — | — | — | 0 |
| 2 | groq | blocked: provider key/model not configured | — | — | — | — | — | 0 |
| 3 | groq | blocked: provider key/model not configured | — | — | — | — | — | 0 |
| 4 | groq | blocked: provider key/model not configured | — | — | — | — | — | 0 |
| 5 | groq | blocked: provider key/model not configured | — | — | — | — | — | 0 |
| 6 | groq | blocked: provider key/model not configured | — | — | — | — | — | 0 |
| 7 | groq | blocked: provider key/model not configured | — | — | — | — | — | 0 |
| 1 | openrouter | blocked: provider key/model not configured | — | — | — | — | — | 0 |
| 2 | openrouter | blocked: provider key/model not configured | — | — | — | — | — | 0 |
| 3 | openrouter | blocked: provider key/model not configured | — | — | — | — | — | 0 |
| 4 | openrouter | blocked: provider key/model not configured | — | — | — | — | — | 0 |
| 5 | openrouter | blocked: provider key/model not configured | — | — | — | — | — | 0 |
| 6 | openrouter | blocked: provider key/model not configured | — | — | — | — | — | 0 |
| 7 | openrouter | blocked: provider key/model not configured | — | — | — | — | — | 0 |

Cross-provider consistency, unsupported non-numeric claims, and recommendation quality require manual comparison against the PDFs. They were not evaluable in this run because no provider completed a valid response. No provider is recommended.