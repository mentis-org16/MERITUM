-- Global admin totals are aggregated in Postgres, independently of paged lists.
create or replace function admin_overview()
returns table (
  codes_issued bigint,
  codes_redeemed bigint,
  codes_used bigint,
  reviews bigint,
  average_score integer,
  under_80 integer
)
language sql
security definer
set search_path = public
as $$
  select
    (select count(*) from codes),
    (select count(*) from codes where redeemed_at is not null),
    (select count(*) from codes where status = 'used'),
    (select count(*) from reports),
    coalesce((select round(avg(score))::integer from reports), 0),
    coalesce((select round(100.0 * count(*) filter (where score < 80) / nullif(count(*), 0))::integer from reports), 0);
$$;

revoke all on function admin_overview() from public, anon, authenticated;
grant execute on function admin_overview() to service_role;
