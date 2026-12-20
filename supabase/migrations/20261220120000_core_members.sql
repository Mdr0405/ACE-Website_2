-- Core members (board members) directory & Supabase Storage bucket for portraits.
-- Stores name, batch/year (e.g. 2024, 2025, 2026, 2027), optional role, photo path,
-- required LinkedIn URL, and optional Instagram ID across all ACE board years.

begin;

create table if not exists public.core_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  batch text not null,
  role text,
  photo text,
  linkedin_url text not null,
  instagram_id text,
  is_current boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint core_members_name_length check (char_length(btrim(name)) between 1 and 120),
  constraint core_members_batch_length check (char_length(btrim(batch)) between 1 and 40),
  constraint core_members_linkedin_length check (char_length(btrim(linkedin_url)) between 1 and 500),
  constraint core_members_instagram_length check (
    instagram_id is null or char_length(btrim(instagram_id)) between 0 and 200
  )
);

create index if not exists idx_core_members_batch
  on public.core_members (batch desc, is_current desc, display_order asc, created_at asc);

alter table public.core_members enable row level security;

revoke all on public.core_members from anon, authenticated;
grant select on public.core_members to anon, authenticated;
grant insert, update, delete on public.core_members to authenticated;

drop policy if exists "Core members public read" on public.core_members;
create policy "Core members public read"
  on public.core_members
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Core members admin insert" on public.core_members;
create policy "Core members admin insert"
  on public.core_members
  for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Core members admin update" on public.core_members;
create policy "Core members admin update"
  on public.core_members
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Core members admin delete" on public.core_members;
create policy "Core members admin delete"
  on public.core_members
  for delete
  to authenticated
  using ((select public.is_admin()));

-- Public storage bucket for core member portraits.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'core-members',
  'core-members',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Core members bucket public read" on storage.objects;
create policy "Core members bucket public read"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'core-members');

drop policy if exists "Core members bucket admin insert" on storage.objects;
create policy "Core members bucket admin insert"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'core-members' and (select public.is_admin()));

drop policy if exists "Core members bucket admin update" on storage.objects;
create policy "Core members bucket admin update"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'core-members' and (select public.is_admin()))
  with check (bucket_id = 'core-members' and (select public.is_admin()));

drop policy if exists "Core members bucket admin delete" on storage.objects;
create policy "Core members bucket admin delete"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'core-members' and (select public.is_admin()));

notify pgrst, 'reload schema';

commit;
