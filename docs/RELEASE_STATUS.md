# MERITUM release status

Date: 2026-12-16  
Branch: `codex/production-readiness-sprint`

## Decisions

**Friend-testing ready: NO for the complete live customer journey.** A separate staging Supabase project, test-only access code, and successful free-provider review smoke test are missing. Sending friends through the live website now could involve the production data path, and the real provider/report recovery workflow has not been verified. Do not send a production access code. A marketing-page-only preview is outside this approval.

**Paid-customer ready: NO.** Isolated database migrations (including migration 004), provider free-quota eligibility, end-to-end review/report recovery, production browser/CSP behavior, mobile checks, and Vercel configuration remain unverified.

## Completed in this continuation

- Constrained Gemini/Groq to explicit free-tier operator confirmation and kept Gemini → Groq → OpenRouter order. OpenRouter model IDs must end in `:free`; free model defaults are configurable via environment variables.
- Removed the canceled seven-PDF provider-comparison harness and replaced its report with a single configuration/smoke-test record.
- Extracted DOCX paragraph text from the single bounded XML extraction pass.
- Improved location scoring to avoid city-list bias and column classification to represent uncertainty.
- Added service-role-only database aggregate function for admin global statistics; admin lists now page independently in 40-row pages. Removed misleading revenue metric.
- Added request and admin audit retention to the scheduled purge and documented implemented retention windows.
- Added configuration/fallback regression coverage for free model restrictions.
- Added multilingual/encoded prompt-injection checks and a regression that uncertain PDF columns receive partial, not full/zero, ATS credit.

## Verified locally

- `npm run typecheck`: passed after changes.
- `npm test`: passed, 29 tests across 3 files.
- `npm run build`: passed after the final code edits.
- `npm run lint`: passed after the final code edits.
- Local production server/browser: home and review pages loaded; review form was legible at 390×844 with no horizontal document overflow and zero console errors. Production response headers include the configured CSP and security headers. CSP still has `unsafe-inline`; this does not verify nonce-based policy behavior.
- Browser checks were limited to the marketing and review form shell. No uploads, provider requests, access-code submission, admin actions, reports or WhatsApp popup flow were triggered.
- Git ignore rules exclude `.env*` except `.env.example`, the OpenRouter key file and `/test_resumes/`; the relevant key file/resume folder were not staged. A whole-history secret scan was not repeated in this continuation.

## Not tested / external blockers

- Connected Supabase account lists only `meritum-production`. No project records were queried; no schema or production data was changed. Migrations 002, 003 and 004 have not been integration-tested.
- No provider call or smoke test ran. Groq credential is missing; Gemini Free account/quota is unverified; no isolated staging workflow is available. Model IDs and free-tier evidence are documented in `PROVIDER_BENCHMARK.md`.
- No complete website workflow, report recovery, failed-provider credit preservation, admin workflow, popup, strict CSP/hydration, Vercel environment or production deployment check was performed. One narrow mobile viewport check is not a device/browser matrix.
- PDF parser still lacks a hard decompressed-stream/CPU isolation budget. Production CSP still allows inline scripts/styles. Sensitive modules have runtime guards but no compile-time `server-only` boundary because npm network access prevented installing the package.

## Exact actions to unblock

1. Create a separate Supabase staging project with no customer data. Apply migrations 001–004 there in order; verify function privileges and run the expiry, lock, concurrency, cap, reissue and report recovery checks in `DEPLOYMENT_CHECKLIST.md`.
2. In Google AI Studio, confirm the project is on Free with billing disabled; set `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, and `GEMINI_FREE_TIER_CONFIRMED=true` only after confirmation.
3. Obtain a Groq key while remaining on Free and without upgrading/adding billing; configure `GROQ_API_KEY`, `GROQ_MODEL=qwen/qwen3.8-27b`, `GROQ_FREE_TIER_CONFIRMED=true` only after console confirmation.
4. Configure `OPENROUTER_API_KEY` and `OPENROUTER_MODEL=google/gemma-4-26b-a4b-it-20260403:free` if using OpenRouter fallback.
5. Add staging DB and private secrets to Vercel Preview variables, run one synthetic end-to-end review and browser/mobile checks. Do not enable paid provider billing.
6. Complete production CSP and PDF resource-limit work, rerun lint/typecheck/tests/build, and obtain owner/legal review of privacy and terms before paid launch.

## Audit totals

Current `PRODUCTION_AUDIT.md` contains 39 findings: 18 Fixed and 21 Partially Fixed; none are marked Open/Not Applicable. “Fixed” describes repository implementation and local regression checks where available, not proof of staging/production integration. The open external and operational blockers above still prevent release approval.
