-- Permit owners to stage photos before the AI draft creates its site row.
alter table public.media add column if not exists owner_id uuid references auth.users(id) on delete cascade;
update public.media as media
set owner_id = sites.owner_id
from public.sites as sites
where media.site_id = sites.id and media.owner_id is null;
alter table public.media alter column owner_id set not null;
alter table public.media alter column site_id drop not null;

drop policy if exists "site owners manage media metadata" on public.media;
create policy "site owners manage media metadata" on public.media
  for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check (
    (select auth.uid()) = owner_id and
    (site_id is null or exists (
      select 1 from public.sites where sites.id = media.site_id and sites.owner_id = (select auth.uid())
    )) and (
      storage_path like ('uploads/' || (select auth.uid())::text || '/%') or
      (site_id is not null and storage_path like (site_id::text || '/%'))
    )
  );

drop policy if exists "site owners upload business media" on storage.objects;
drop policy if exists "site owners read business media" on storage.objects;
drop policy if exists "site owners update business media" on storage.objects;
drop policy if exists "site owners delete business media" on storage.objects;

create policy "site owners upload business media" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'business-media' and (
      exists (select 1 from public.sites where sites.id::text = (storage.foldername(name))[1] and sites.owner_id = (select auth.uid())) or
      ((storage.foldername(name))[1] = 'uploads' and (storage.foldername(name))[2] = (select auth.uid())::text)
    )
  );
create policy "site owners read business media" on storage.objects
  for select to authenticated using (
    bucket_id = 'business-media' and (
      exists (select 1 from public.sites where sites.id::text = (storage.foldername(name))[1] and sites.owner_id = (select auth.uid())) or
      ((storage.foldername(name))[1] = 'uploads' and (storage.foldername(name))[2] = (select auth.uid())::text)
    )
  );
create policy "site owners update business media" on storage.objects
  for update to authenticated using (
    bucket_id = 'business-media' and (
      exists (select 1 from public.sites where sites.id::text = (storage.foldername(name))[1] and sites.owner_id = (select auth.uid())) or
      ((storage.foldername(name))[1] = 'uploads' and (storage.foldername(name))[2] = (select auth.uid())::text)
    )
  ) with check (
    bucket_id = 'business-media' and (
      exists (select 1 from public.sites where sites.id::text = (storage.foldername(name))[1] and sites.owner_id = (select auth.uid())) or
      ((storage.foldername(name))[1] = 'uploads' and (storage.foldername(name))[2] = (select auth.uid())::text)
    )
  );
create policy "site owners delete business media" on storage.objects
  for delete to authenticated using (
    bucket_id = 'business-media' and (
      exists (select 1 from public.sites where sites.id::text = (storage.foldername(name))[1] and sites.owner_id = (select auth.uid())) or
      ((storage.foldername(name))[1] = 'uploads' and (storage.foldername(name))[2] = (select auth.uid())::text)
    )
  );
