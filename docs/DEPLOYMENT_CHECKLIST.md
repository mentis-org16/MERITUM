# MERITUM staging and deployment checklist

Do not use a production customer database for validation. Complete the staging steps first and record the deployment owner/date.

## Supabase

- [ ] Create or select an isolated staging Supabase project with no customer data.
- [ ] Apply migrations in order: `001_init.sql`, `002_review_lock_ownership.sql`, `003_atomic_code_reissue.sql`.
- [ ] Verify RLS is enabled and no anon/authenticated policies expose service-role tables.
- [ ] Verify service-role-only function grants for `complete_review`, `rate_limit_allow`, and `reissue_code`.
- [ ] Run integration checks for expiry, request-lock ownership/takeover, daily-cap placement, code reissue concurrency, report retention, and database reachability.
- [ ] Confirm purge behavior voids expired unused and active codes and removes expired reports/rate-limit windows.
- [ ] Apply to production only after staging verification and a reviewed backup/rollback plan.

## Vercel environment variables

Set private variables in the server environment only. Never expose provider or Supabase keys with a `NEXT_PUBLIC_` prefix.

Required private names:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SESSION_SECRET`
- `CODE_PEPPER`
- `IP_PEPPER`
- `ADMIN_PASSWORD`
- `CRON_SECRET`
- At least one of `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`
- `OPENROUTER_MODEL` when OpenRouter is enabled

Optional provider settings: `GEMINI_MODEL`, `GROQ_MODEL`, `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`. The legacy LLM variables map only to the provider named by `LLM_PROVIDER`; migrate Gemini to `GEMINI_API_KEY` and remove the legacy settings after confirming deployment.

Public display/configuration names: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_REVIEW_PRICE_PKR`, `NEXT_PUBLIC_REBUILD_PRICE_PKR`. Optional capacity setting: `DAILY_REVIEW_CAP`.

## Provider operation

- [ ] Configure credentials and model IDs for providers to be used. Production order is Gemini → Groq → OpenRouter.
- [ ] Run `npm run benchmark:providers` after credentials and rate estimates are supplied; inspect `docs/PROVIDER_BENCHMARK.md` and manually compare each finding to its source PDF.
- [ ] Do not select or advertise an OpenRouter model until all seven resumes have completed with valid schemas and hallucination/recommendation quality has been reviewed.
- [ ] Exercise transient failure, malformed output, timeout, and all-provider failure in staging; verify one credit maximum and lock recovery.

## Application end-to-end checks

- [ ] Upload all seven synthetic PDFs through the site in general and job-specific modes, including each experience level.
- [ ] Verify invalid, empty, unreadable, oversized, duplicate, interrupted and image-only uploads fail safely without consuming a review.
- [ ] Verify report generation, reload, same-code recovery after stream interruption, delete, expiry, and multi-use report recovery.
- [ ] Check browser console/network responses for sensitive fields and provider details.
- [ ] Verify desktop and mobile layouts, popup-allowed and popup-blocked WhatsApp handoffs, admin confirmations, pending states and logout failures.
- [ ] Confirm CSP behavior and hydration in a production-like browser session.

## Current external blockers

- No isolated staging Supabase database was available in this sprint; migrations 002 and 003 remain unapplied/unverified here.
- Local Groq credentials are absent and `OPENROUTER_MODEL` is unset. Gemini requests failed at network/provider call time during the attempted benchmark. No model winner is selected.
- No production Vercel environment, browser E2E session or mobile device validation was performed.
