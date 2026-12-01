-- Keep a navigable version chain so undo can move backward without discarding history.
alter table public.site_versions add column if not exists parent_version_id uuid references public.site_versions(id) on delete set null;
alter table public.site_versions add column if not exists is_current boolean not null default false;

with ordered_versions as (
  select id, site_id,
    lag(id) over (partition by site_id order by created_at, id) as parent_id,
    row_number() over (partition by site_id order by created_at desc, id desc) as newest_first
  from public.site_versions
)
update public.site_versions as versions
set parent_version_id = ordered_versions.parent_id,
    is_current = (ordered_versions.newest_first = 1)
from ordered_versions
where versions.id = ordered_versions.id;

create unique index if not exists site_versions_one_current_idx
  on public.site_versions (site_id) where is_current;

create or replace function public.commit_site_revision(
  p_site_id uuid,
  p_owner_id uuid,
  p_content jsonb,
  p_theme jsonb,
  p_note text default 'Saved changes'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  parent_id uuid;
  revision_id uuid;
begin
  perform 1 from public.sites where id = p_site_id and owner_id = p_owner_id for update;
  if not found then return null; end if;

  select id into parent_id from public.site_versions
    where site_id = p_site_id and is_current for update;
  update public.site_versions set is_current = false where site_id = p_site_id and is_current;

  insert into public.site_versions (site_id, content, theme, note, parent_version_id, is_current)
  values (p_site_id, p_content, p_theme, left(coalesce(p_note, 'Saved changes'), 160), parent_id, true)
  returning id into revision_id;

  update public.sites set content = p_content, theme = p_theme, updated_at = now()
    where id = p_site_id and owner_id = p_owner_id;
  return revision_id;
end;
$function$;

create or replace function public.undo_site_revision(p_site_id uuid, p_owner_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  active_id uuid;
  previous_id uuid;
  previous_content jsonb;
  previous_theme jsonb;
begin
  perform 1 from public.sites where id = p_site_id and owner_id = p_owner_id for update;
  if not found then return null; end if;

  select id, parent_version_id into active_id, previous_id
    from public.site_versions where site_id = p_site_id and is_current for update;
  if active_id is null or previous_id is null then return null; end if;

  select content, theme into previous_content, previous_theme
    from public.site_versions where id = previous_id and site_id = p_site_id;
  if not found then return null; end if;

  update public.site_versions set is_current = false where id = active_id;
  update public.site_versions set is_current = true where id = previous_id;
  update public.sites set content = previous_content, theme = previous_theme, updated_at = now()
    where id = p_site_id and owner_id = p_owner_id;
  return previous_id;
end;
$function$;

revoke all on function public.commit_site_revision(uuid, uuid, jsonb, jsonb, text) from public, anon, authenticated;
revoke all on function public.undo_site_revision(uuid, uuid) from public, anon, authenticated;
grant execute on function public.commit_site_revision(uuid, uuid, jsonb, jsonb, text) to service_role;
grant execute on function public.undo_site_revision(uuid, uuid) to service_role;
