-- SiteCraft AI foundation: owner-managed sites, version history, media metadata and usage.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $function$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do nothing;
  return new;
end;
$function$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique check (slug = lower(slug) and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 2 and 48),
  business_type text not null check (business_type in ('cafe', 'stay', 'portfolio', 'shop', 'clinic')),
  template_id text not null check (template_id in ('cafe', 'stay', 'portfolio')),
  content jsonb not null default '{}'::jsonb,
  theme jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'published')),
  custom_domain text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sites_owner_updated_idx on public.sites (owner_id, updated_at desc);
create index if not exists sites_published_slug_idx on public.sites (slug) where status = 'published';

create table if not exists public.site_versions (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  content jsonb not null,
  theme jsonb not null,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists site_versions_site_created_idx on public.site_versions (site_id, created_at desc);

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  storage_path text not null unique,
  alt_text text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists media_site_idx on public.media (site_id);

create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_day date not null default (timezone('utc', now())::date),
  count integer not null default 0 check (count >= 0),
  primary key (user_id, usage_day)
);

alter table public.profiles enable row level security;
alter table public.sites enable row level security;
alter table public.site_versions enable row level security;
alter table public.media enable row level security;
alter table public.ai_usage enable row level security;

create policy "profiles are private to their owner" on public.profiles
  for all to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "owners manage their sites" on public.sites
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "published sites are public" on public.sites
  for select to anon, authenticated using (status = 'published');
create policy "site owners manage versions" on public.site_versions
  for all to authenticated
  using (exists (select 1 from public.sites where sites.id = site_versions.site_id and sites.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.sites where sites.id = site_versions.site_id and sites.owner_id = (select auth.uid())));
create policy "site owners manage media metadata" on public.media
  for all to authenticated
  using (exists (select 1 from public.sites where sites.id = media.site_id and sites.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.sites where sites.id = media.site_id and sites.owner_id = (select auth.uid())));
create policy "users can read their own AI usage" on public.ai_usage
  for select to authenticated using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('business-media', 'business-media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = excluded.allowed_mime_types;
create policy "site owners upload business media" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'business-media' and exists (
      select 1 from public.sites where sites.id::text = (storage.foldername(name))[1] and sites.owner_id = (select auth.uid())
    )
  );
create policy "site owners read business media" on storage.objects
  for select to authenticated using (
    bucket_id = 'business-media' and exists (
      select 1 from public.sites where sites.id::text = (storage.foldername(name))[1] and sites.owner_id = (select auth.uid())
    )
  );
create policy "site owners update business media" on storage.objects
  for update to authenticated using (
    bucket_id = 'business-media' and exists (
      select 1 from public.sites where sites.id::text = (storage.foldername(name))[1] and sites.owner_id = (select auth.uid())
    )
  ) with check (
    bucket_id = 'business-media' and exists (
      select 1 from public.sites where sites.id::text = (storage.foldername(name))[1] and sites.owner_id = (select auth.uid())
    )
  );
create policy "site owners delete business media" on storage.objects
  for delete to authenticated using (
    bucket_id = 'business-media' and exists (
      select 1 from public.sites where sites.id::text = (storage.foldername(name))[1] and sites.owner_id = (select auth.uid())
    )
  );
