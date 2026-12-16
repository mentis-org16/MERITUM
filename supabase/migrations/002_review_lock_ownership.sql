-- Bind each review lock to one request and reject completion after code expiry.
alter table codes add column if not exists processing_token uuid;

drop function if exists complete_review(uuid,text,text,text,text,text,int,text,text,jsonb);

create function complete_review(
 p_code_id uuid,p_processing_token uuid,p_daily_cap int,p_public_token text,p_mode text,
 p_level text,p_region text,p_target_role text,p_score int,p_band text,
 p_content_hash text,p_result jsonb
) returns uuid language plpgsql security definer set search_path=public as $$
declare report_uuid uuid; used int; allowed int;
begin
 select analyses_used,analyses_allowed into used,allowed from codes
 where id=p_code_id and status='active' and processing_token=p_processing_token
   and processing_since is not null and expires_at>now()
 for update;
 if not found or used>=allowed then raise exception 'review_lock_lost'; end if;
 if p_daily_cap<1 or p_daily_cap>100000 then raise exception 'invalid_daily_review_capacity'; end if;
 if not rate_limit_allow('global:daily-review',p_daily_cap,86400) then
   raise exception 'daily_review_capacity_exhausted';
 end if;
 insert into reports(code_id,public_token,mode,level,region,target_role,score,band,content_hash,result)
 values(p_code_id,p_public_token,p_mode,p_level,p_region,p_target_role,p_score,p_band,p_content_hash,p_result)
 returning id into report_uuid;
 update codes set analyses_used=used+1,status=case when used+1>=allowed then 'used' else 'active' end,
   processing_since=null,processing_token=null where id=p_code_id and processing_token=p_processing_token;
 return report_uuid;
end; $$;
revoke all on function complete_review(uuid,uuid,int,text,text,text,text,text,int,text,text,jsonb) from public,anon,authenticated;
grant execute on function complete_review(uuid,uuid,int,text,text,text,text,text,int,text,text,jsonb) to service_role;
