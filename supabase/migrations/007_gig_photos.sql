-- Migration 007: gig photos (docs/07 deviation at user request — post attachments,
-- deliverable itself stays links-only). Public Storage bucket, server-mediated
-- uploads via service role (POST /api/uploads/gig-photos); anon/authenticated
-- get read-only access through the policy below. Run after 006, or use schema.sql.

alter table public.gigs add column if not exists photos text[] default '{}';

insert into storage.buckets (id, name, public)
values ('gig-photos', 'gig-photos', true)
on conflict (id) do nothing;

drop policy if exists "gig photos public read" on storage.objects;
create policy "gig photos public read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'gig-photos');
