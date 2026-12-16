# Document extraction

## Architecture and behavior

The review route receives a PDF or DOCX as multipart form data and passes the uploaded `File` to `lib/document-extraction.ts`. Existing request-size and file-size checks remain in place. No upload is written to disk or object storage. The existing `lib/file-parser.ts` is the final parser and supplies the file health data used by the review rubric. Extraction is separate from AI evaluation: normalized text continues through production's existing Gemini/OpenAI configuration and evaluation logic unchanged.

The intended future order is Word2MD, then the existing parser. Nutrient is excluded from that chain. At present, both built-in provider adapters deliberately fail closed; production always uses the existing parser. The Word2MD call is only injectable in unit tests and cannot be enabled by environment variables. A normalized result contains bounded Markdown/text, structured section fields, validation metadata, warnings, and a provider identifier. Results below 100 words, below 80 characters, or beginning with an error marker are rejected and the existing parser is tried.

## Configuration

The `.env.example` variables are server-only:

| Variable | Default | Purpose/status |
| --- | --- | --- |
| `DOCUMENT_EXTERNAL_EXTRACTION_ENABLED` | `false` | Global opt-in gate. Production hard-disables external extraction regardless of this value. |
| `DOCUMENT_EXTRACTION_TIMEOUT_MS` | `8000` | Timeout applied to the testable Word2MD extension point. |
| `WORD2MD_ENABLED` | `false` | Provider-specific gate. The built-in adapter remains disabled until the provider protocol and terms are verified. |
| `WORD2MD_API_KEY` | empty | Server-only credential; do not use a `NEXT_PUBLIC_` name. |
| `NUTRIENT_ENABLED` | `false` | Documented for visibility; this flag is not read by the production chain. |
| `NUTRIENT_API_KEY` | empty | Do not configure for applicant data; Nutrient is blocked from production. |

All three Word2MD gates (global opt-in, provider enable flag, and server credential) are required even in the non-production extension point. The current code does not make a network request. Do not add endpoint, authentication, or response assumptions until verified against provider documentation and account terms.

## Privacy, cost and release blockers

The existing parser processes uploads in memory. Resume text is later sent to the configured AI evaluation provider as documented in the privacy policy; extraction and evaluation are separate steps. This change does not add upload storage, database migrations, or change privacy-policy promises.

Nutrient must not process real applicant CVs. Its free-plan retention/training terms and potential usage charges have not been established as compatible with MERITUM's privacy and zero-cost requirements. It is deliberately absent from the fallback order.

Word2MD remains disabled. Privacy terms, free-quota eligibility, endpoint, authentication, and response format have not been independently verified. No live call was made and no applicant CV was sent. These are release blockers for enabling external extraction. Keep external extraction off until the terms and free quota are verified without spending money and a reviewed adapter is implemented.

## Tests and synthetic fixtures

Run the mocked tests with:

```sh
npm test -- --run tests/document-extraction.test.ts
```

The tests mock provider responses and cover normalization, successful mock output, HTTP/provider failures, timeout, malformed and empty output, incomplete extraction, configuration and authentication failures, fallback, the production Nutrient block, client-secret boundaries, and memory-only handling. They do not contact either provider.

The seven synthetic PDFs in the local, untracked `test_resumes/` directory are intentionally not committed. When those files are present, run all seven with:

```sh
npm test -- --run tests/resume-fixtures.test.ts --silent=false --reporter=verbose
```

| Fixture | Processed | Path | Normalized output usable | Failure |
| --- | --- | --- | --- | --- |
| Alex Valdez — AI Engineer Resume.pdf | Yes | Existing parser | Yes | None |
| Annabeth Chase — Senior Architectural Designer Resume.pdf | Yes | Existing parser | Yes | None |
| John Grace — Software Engineer Resume.pdf | Yes | Existing parser | Yes | None |
| Nico di Angelo — Executive Sous Chef Resume.pdf | Yes | Existing parser | Yes | None |
| Percy Jackson — Marine Biologist Resume.pdf | Yes | Existing parser | Yes | None |
| Rae Dare — Actress Resume.pdf | Yes | Existing parser | Yes | None |
| resume#1.pdf | Yes | Existing parser | Yes | None |

The fixture test records processing status and normalized output usability without printing extracted resume contents. It skips when `test_resumes/` is absent from a clean checkout; the seven local fixture results above were verified on the integration workspace.
