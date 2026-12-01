-- Atomically reserve one of the authenticated user's daily AI calls.
create or replace function public.reserve_ai_call(p_user_id uuid, p_daily_limit integer default 5)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  reserved_count integer;
begin
  if p_user_id is null or p_daily_limit < 1 or p_daily_limit > 100 then
    return false;
  end if;

  insert into public.ai_usage (user_id, usage_day, count)
  values (p_user_id, timezone('utc', now())::date, 1)
  on conflict (user_id, usage_day) do update
    set count = public.ai_usage.count + 1
    where public.ai_usage.count < p_daily_limit
  returning count into reserved_count;

  return found;
end;
$function$;

revoke all on function public.reserve_ai_call(uuid, integer) from public, anon, authenticated;
grant execute on function public.reserve_ai_call(uuid, integer) to service_role;
