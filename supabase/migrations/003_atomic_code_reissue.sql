create or replace function reissue_code(p_id uuid,p_code_hash text,p_code_hint text)
returns uuid language plpgsql security definer set search_path=public as $$
declare old_code codes%rowtype; replacement_id uuid;
begin
 select * into old_code from codes where id=p_id and status in ('unused','active') for update;
 if not found then raise exception 'code_not_reissuable'; end if;
 update codes set status='void',processing_since=null,processing_token=null where id=p_id;
 insert into codes(code_hash,code_hint,label,analyses_allowed,reissued_from)
 values(p_code_hash,p_code_hint,old_code.label,old_code.analyses_allowed,p_id)
 returning id into replacement_id;
 return replacement_id;
end; $$;
revoke all on function reissue_code(uuid,text,text) from public,anon,authenticated;
grant execute on function reissue_code(uuid,text,text) to service_role;
