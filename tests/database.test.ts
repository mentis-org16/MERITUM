import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const migration = await readFile(new URL("../supabase/migrations/001_init.sql", import.meta.url), "utf8");
const securityMigration = await readFile(new URL("../supabase/migrations/002_review_lock_ownership.sql", import.meta.url), "utf8");
const reissueMigration = await readFile(new URL("../supabase/migrations/003_atomic_code_reissue.sql", import.meta.url), "utf8");
const requestsRoute = await readFile(new URL("../app/api/requests/route.ts", import.meta.url), "utf8");

describe("Supabase transaction invariants", () => {
  it("locks an active code and inserts the report before consuming the allowed review", () => {
    const completion = migration.match(/create or replace function complete_review[\s\S]*?\$\$;/)?.[0] || "";
    expect(completion).toMatch(/status='active'/);
    expect(completion).toMatch(/processing_since is not null/);
    expect(completion).toMatch(/for update/i);
    expect(completion.indexOf("insert into reports")).toBeGreaterThan(-1);
    expect(completion.indexOf("update codes set analyses_used=used+1")).toBeGreaterThan(completion.indexOf("insert into reports"));
    expect(completion).toMatch(/used>=allowed/);
  });

  it("uses a transactional database rate counter and keeps all tables server-only", () => {
    expect(migration).toMatch(/on conflict\(key,window_start\) do update set count=rate_limits.count\+1/i);
    for (const table of ["codes", "reports", "requests", "rate_limits"]) {
      expect(migration).toMatch(new RegExp(`alter table ${table} enable row level security`, "i"));
    }
    expect(migration).toMatch(/revoke all on function rate_limit_allow[\s\S]*?from public,anon,authenticated/i);
  });

  it("binds review completion to the owning lock and counts only committed reviews", () => {
    expect(securityMigration).toMatch(/processing_token=p_processing_token/);
    expect(securityMigration).toMatch(/expires_at>now\(\)/);
    expect(securityMigration).toMatch(/rate_limit_allow\('global:daily-review'/);
    expect(securityMigration).toMatch(/daily_review_capacity_exhausted/);
    expect(securityMigration).toMatch(/drop function if exists complete_review/);
  });

  it("reissues an eligible code and inserts its replacement in one database transaction", () => {
    expect(reissueMigration).toMatch(/for update/i);
    expect(reissueMigration).toMatch(/status in \('unused','active'\)/);
    expect(reissueMigration.indexOf("update codes set status='void'")).toBeGreaterThan(-1);
    expect(reissueMigration.indexOf("insert into codes")).toBeGreaterThan(reissueMigration.indexOf("update codes set status='void'"));
    expect(reissueMigration).toMatch(/revoke all on function reissue_code/);
  });

  it("associates rebuild requests with an unexpired report token", () => {
    expect(requestsRoute).toMatch(/input\.type===\"rebuild\"/);
    expect(requestsRoute).toMatch(/reportToken/);
    expect(requestsRoute).toMatch(/gt\(\"expires_at\",new Date\(\)\.toISOString\(\)\)/);
    expect(requestsRoute).toMatch(/report_id:reportId/);
  });
});
