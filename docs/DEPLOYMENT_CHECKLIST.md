# Staging and deployment checklist

Production deployment and migration execution were not performed in this sprint. Never point local or test code at the production Supabase database.

## 1. Isolated Supabase staging

- [ ] Create a separate Supabase project named for staging with no production/customer data. The connected account currently lists only `meritum-production`.
- [ ] In Supabase Dashboard → SQL Editor on the staging project, review and apply, in order: `supabase/migrations/001_init.sql`, `002_review_lock_ownership.sql`, `003_atomic_code_reissue.sql`, `004_admin_overview.sql`. Confirm only the staging project ref in the dashboard before applying.
- [ ] Verify the functions `rate_limit_allow`, `complete_review`, `reissue_code`, and `admin_overview` have `EXECUTE` for `service_role` only; tables have RLS enabled and no anon/authenticated policies.
- [ ] Run isolated integration checks for expired code redemption/review, lock takeover and ownership, concurrent same-code review, daily cap, failed-review credit preservation, reissue concurrency, report save/retrieval/recovery and report expiry.
- [ ] Record migration versions and test output. Do not apply to production until staging checks pass and an owner-reviewed backup and rollback plan exists.

## 2. Vercel project configuration

In Vercel Dashboard → Project → Settings → Environment Variables, add server-only variables (Production/Preview/Development scopes chosen intentionally):

Required: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET` (32+ random chars), `CODE_PEPPER` (32+ random chars), `IP_PEPPER` (32+ random chars), `ADMIN_PASSWORD` (16+ unique chars), `CRON_SECRET` (32+ random chars), and at least one usable free-tier provider credential.

Provider names: `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FREE_TIER_CONFIRMED`; `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_FREE_TIER_CONFIRMED`; `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`. Suggested current model IDs are recorded in `PROVIDER_BENCHMARK.md`. Gemini and Groq confirmation must be `true` only after confirming the account stays on Free and has no billing/paid upgrade; an exhausted quota must remain a failure. OpenRouter model must end with `:free`; the application enforces it.

Legacy Gemini mapping still accepts `LLM_PROVIDER=gemini`, `LLM_API_KEY`, `LLM_MODEL`; migrate to `GEMINI_API_KEY`/`GEMINI_MODEL` and remove legacy settings after validating. Never use a `NEXT_PUBLIC_` prefix for server credentials. Optional capacity: `DAILY_REVIEW_CAP`.

Public display settings: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_REVIEW_PRICE_PKR`, `NEXT_PUBLIC_REBUILD_PRICE_PKR`.

## 3. Safe release sequence

1. Apply and verify the four migrations on staging only.
2. Configure staging Vercel preview variables with staging database credentials and confirmed free provider credentials.
3. Issue test-only access codes in staging; run one synthetic end-to-end review, report refresh/recovery, and failure/credit checks.
4. Run desktop and mobile browser checks, privacy/terms review, admin stats and CSP/hydration checks.
5. Review Vercel build and function logs for errors and verify `/api/health` reports each dependency correctly. Logs must not include secrets or CV content.
6. Before any production migration, take a reviewed backup and schedule a maintenance window. Deploy app code, apply tested migrations, then run smoke checks using a dedicated production health check without customer PII.

## 4. Rollback

- Revert the Vercel deployment to the last known good deployment from Vercel Dashboard → Deployments. Do not roll back by deleting user records.
- These additive/function migrations have no automatic destructive down migration. If a function change must be reverted, restore the previous function definition from the immediately prior migration after reviewing its dependencies. Do not drop columns/tables in an emergency rollback.
- Keep the database schema forward-compatible with the prior app deployment; disable the feature using app configuration only if its safe behavior is documented and tested.

## Current blockers

- No isolated staging Supabase project/credentials are available; migration integration tests remain blocked. The only connected project is production and was not accessed.
- Local Groq key is absent. Provider account free-tier status and successful free-quota call are not verified; no provider smoke test ran.
- No isolated test code, browser end-to-end run, mobile device test, or Vercel project configuration was available in this execution.
- Migration 004 admin aggregates were code-reviewed but not applied to a database.
