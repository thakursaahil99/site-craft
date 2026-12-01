-- SiteCraft AI v2: spec-aligned limits, public site photos, and housekeeping.

-- 1. Daily AI limit now defaults to 30 calls per user (spec), still capped at 100.
create or replace function public.reserve_ai_call(p_user_id uuid, p_daily_limit integer default 30)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if p_user_id is null or p_daily_limit < 1 or p_daily_limit > 100 then
    return false;
  end if;

  insert into public.ai_usage (user_id, usage_day, count)
  values (p_user_id, timezone('utc', now())::date, 1)
  on conflict (user_id, usage_day) do update
    set count = public.ai_usage.count + 1
    where public.ai_usage.count < p_daily_limit;

  return found;
end;
$function$;

revoke all on function public.reserve_ai_call(uuid, integer) from public, anon, authenticated;
grant execute on function public.reserve_ai_call(uuid, integer) to service_role;

-- Give an AI call back when the provider fails, so users are not charged for errors.
create or replace function public.release_ai_call(p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $function$
  update public.ai_usage set count = greatest(count - 1, 0)
  where user_id = p_user_id and usage_day = timezone('utc', now())::date;
$function$;

revoke all on function public.release_ai_call(uuid) from public, anon, authenticated;
grant execute on function public.release_ai_call(uuid) to service_role;

-- 2. Photos shown on public websites must be publicly readable. Object names contain
--    random UUIDs, uploads stay owner-scoped by the existing insert/update/delete policies.
update storage.buckets set public = true where id = 'business-media';

-- 3. Keep sites.updated_at fresh on any direct update.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at = now();
  return new;
end;
$function$;

drop trigger if exists sites_touch_updated_at on public.sites;
create trigger sites_touch_updated_at before update on public.sites
  for each row execute procedure public.touch_updated_at();

-- 4. Fast custom-domain lookups for the hostname proxy.
create index if not exists sites_custom_domain_published_idx
  on public.sites (custom_domain) where status = 'published' and custom_domain is not null;
