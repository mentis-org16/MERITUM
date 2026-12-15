import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const migration = await readFile(new URL("../supabase/migrations/001_init.sql", import.meta.url), "utf8");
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

  it("associates rebuild requests with an unexpired report token", () => {
    expect(requestsRoute).toMatch(/input\.type===\"rebuild\"/);
    expect(requestsRoute).toMatch(/reportToken/);
    expect(requestsRoute).toMatch(/gt\(\"expires_at\",new Date\(\)\.toISOString\(\)\)/);
    expect(requestsRoute).toMatch(/report_id:reportId/);
  });
});
