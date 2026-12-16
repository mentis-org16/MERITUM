# MERITUM

MERITUM is a code-gated resume review product built by Mentis AI in Islamabad. It accepts PDF and DOCX files, scores general or job-specific resumes, and provides evidence-based fixes. It is a standalone Next.js application for Vercel, with Supabase for server-only persistence and a configurable Gemini/OpenAI provider.

## Local setup

Requirements: Node.js 20.11+, npm, a Supabase project and (for live reports) an LLM API key.

```sh
npm install
cp .env.example .env.local
# Fill required values. For local UI and unit tests, Supabase/LLM may remain unset.
npm run dev
```

Without an LLM key, the application uses a clearly labelled deterministic development report only when `NODE_ENV !== production`. Production never silently produces a mock report; configure a live provider.

## Database setup

Run the SQL files in `supabase/migrations/` in numeric order in the Supabase SQL Editor before accepting traffic. Every table has RLS enabled and no client policies. Keep only the service-role key in `SUPABASE_SERVICE_ROLE_KEY`; it is server-only. The migrations install atomic rate-limit, report-completion and processing-lock ownership controls. To purge manually, delete expired rows from `reports`, delete `rate_limits` rows older than one day, then mark expired `unused` codes `void` (the scheduled endpoint does this daily).

## Environment variables

See `.env.example`; each variable includes an inline comment. Generate distinct secrets with `openssl rand -base64 32` for `SESSION_SECRET`, `CODE_PEPPER`, `IP_PEPPER` and `CRON_SECRET`. Set `ADMIN_PASSWORD` to a unique high-entropy password. Configure one or more of `GEMINI_API_KEY`, `GROQ_API_KEY` and `OPENROUTER_API_KEY`; providers are attempted in that order. Set model overrides with `GEMINI_MODEL`, `GROQ_MODEL` and `OPENROUTER_MODEL`. `OPENROUTER_MODEL` is required when enabling OpenRouter and should be chosen after model evaluation. `NEXT_PUBLIC_SITE_URL`, WhatsApp number, and prices are public display configuration. Never prefix private keys with `NEXT_PUBLIC_`.

## Deploy to Vercel

1. Import `mentis-org16/MERITUM` from GitHub as a Next.js project.
2. Set required environment variables from `.env.example` in Vercel Project Settings for Production and Preview as appropriate. Add provider credentials only in the server environment.
3. Run every migration in Supabase SQL Editor, in order, before accepting production traffic.
4. Deploy. `vercel.json` schedules `/api/cron/purge` daily; configure the same `CRON_SECRET` value in Vercel and the deployment environment.
5. Confirm `NEXT_PUBLIC_SITE_URL` matches the deployed canonical URL, then run a full test review with a dedicated code and test resume.

No Manus hosting, SDK, database, auth, storage or LLM is used by this repository.

## Code lifecycle

Admins create codes; only a SHA-256 peppered hash and last-three-character hint are stored. Redemption activates a code and issues a signed, httpOnly 24-hour cookie. Review requests acquire an atomic five-minute processing lock. Only after parse, analysis validation, deterministic scoring, report insertion and code consumption succeed does the code count as used. Failed requests release the lock. Reissue voids the prior code and creates a linked replacement. Reports use 32-byte random unguessable tokens and expire after seven days.

## Tuning and operating

Scoring categories, weights and thresholds are centralized in `lib/rubric.ts`; role packs live in `lib/roles.ts`, action verbs in `lib/verbs.ts`. Codes, requests and review statistics are administered at `/admin`. The admin password is configured by environment. Report data includes personal evidence snippets; use the report delete action to erase it early.

## Tests and security notes

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm audit
```

Tests cover deterministic score ordering, keyword matching including technical punctuation, evidence quote checks, code hashing/format, origin checks, rate-limit policy, and injection detection. Synthetic binary fixture coverage is added for file parsing. User file buffers are processed in memory and never persisted. File extensions are verified against signatures; PDF page count and extracted text are bounded. Resumes and job descriptions are untrusted input and are never rendered as HTML. API errors do not return stack traces.

Document extraction architecture, provider gates, privacy and billing blockers, mocked adapter test commands, and the results for all seven synthetic CV fixtures are recorded in [docs/DOCUMENT_EXTRACTION.md](docs/DOCUMENT_EXTRACTION.md). External extraction is disabled; production uses the existing parser. Nutrient is blocked from production, and Word2MD remains unavailable until its terms and protocol are verified.

Known limits: the product does not take payments, send email, provide user accounts, edit resumes, or support Urdu. Service-role migrations must be run once by the project owner in Supabase SQL Editor when database-management credentials are unavailable. AI output quality depends on the selected provider and model. Scanned PDFs are rejected; users must export text-based PDFs.

## Assumptions

- Followed the supplied copy values, contact email, default phone and manual prices, with environment overrides.
- The one supplied square Mentis logo is used as the product mark; the live site has no separate MERITUM artwork.
- The reference's Arial/Helvetica system font stacks and measured monochrome colors are used; no third-party font fetch is needed.
- The specification's table DDL accidentally restricts `analyses_allowed` to exactly 1 while its admin requirement says 1–3; the migration implements 1–3.
- A development-only deterministic report is available with no configured LLM, but production fails closed until the live provider is configured.
- Database schema installation is documented for SQL Editor; only service-role access, not Supabase SQL-management credentials, is available in this environment.
