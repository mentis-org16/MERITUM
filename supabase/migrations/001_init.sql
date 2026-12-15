create extension if not exists pgcrypto;
create table if not exists codes (
 id uuid primary key default gen_random_uuid(), code_hash text not null unique, code_hint text not null, label text,
 status text not null default 'unused' check(status in ('unused','active','used','void')),
 analyses_allowed int not null default 1 check(analyses_allowed between 1 and 3), analyses_used int not null default 0,
 processing_since timestamptz, redeemed_at timestamptz, expires_at timestamptz not null default(now()+interval '30 days'),
 reissued_from uuid references codes(id), created_at timestamptz not null default now()
);
create table if not exists reports (
 id uuid primary key default gen_random_uuid(), code_id uuid not null references codes(id) on delete cascade,
 public_token text not null unique, mode text not null check(mode in ('general','job')), level text not null, region text not null,
 target_role text, score int not null check(score between 0 and 100), band text not null, content_hash text not null,
 result jsonb not null, created_at timestamptz not null default now(), expires_at timestamptz not null default(now()+interval '7 days')
);
create index if not exists reports_code_id_idx on reports(code_id); create index if not exists reports_expires_at_idx on reports(expires_at);
create table if not exists requests (
 id uuid primary key default gen_random_uuid(), type text not null check(type in ('code','rebuild')), name text, whatsapp text,
 report_id uuid references reports(id) on delete set null, note text, status text not null default 'new' check(status in ('new','handled')), created_at timestamptz not null default now()
);
create table if not exists rate_limits(key text not null,window_start timestamptz not null,count int not null default 0,primary key(key,window_start));
create table if not exists admin_audit (
 id uuid primary key default gen_random_uuid(),
 action text not null check(action in ('admin-login','admin-logout','code-created','code-voided','code-reissued','request-handled')),
 created_at timestamptz not null default now()
);
alter table codes enable row level security; alter table reports enable row level security; alter table requests enable row level security; alter table rate_limits enable row level security; alter table admin_audit enable row level security;
-- No policies on purpose: only the server-side service role can access these tables.
create or replace function rate_limit_allow(p_key text,p_limit int,p_window_seconds int) returns boolean language plpgsql security definer set search_path=public as $$
declare bucket timestamptz; n int; begin bucket=to_timestamp(floor(extract(epoch from now())/p_window_seconds)*p_window_seconds); insert into rate_limits(key,window_start,count) values(p_key,bucket,1) on conflict(key,window_start) do update set count=rate_limits.count+1 returning count into n; return n<=p_limit; end; $$;
revoke all on function rate_limit_allow(text,int,int) from public,anon,authenticated; grant execute on function rate_limit_allow(text,int,int) to service_role;
create or replace function complete_review(p_code_id uuid,p_public_token text,p_mode text,p_level text,p_region text,p_target_role text,p_score int,p_band text,p_content_hash text,p_result jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare report_uuid uuid; used int; allowed int; begin select analyses_used,analyses_allowed into used,allowed from codes where id=p_code_id and status='active' and processing_since is not null for update; if not found or used>=allowed then raise exception 'review_lock_lost'; end if; insert into reports(code_id,public_token,mode,level,region,target_role,score,band,content_hash,result) values(p_code_id,p_public_token,p_mode,p_level,p_region,p_target_role,p_score,p_band,p_content_hash,p_result) returning id into report_uuid; update codes set analyses_used=used+1,status=case when used+1>=allowed then 'used' else 'active' end,processing_since=null where id=p_code_id; return report_uuid; end; $$;
revoke all on function complete_review(uuid,text,text,text,text,text,int,text,text,jsonb) from public,anon,authenticated; grant execute on function complete_review(uuid,text,text,text,text,text,int,text,text,jsonb) to service_role;
