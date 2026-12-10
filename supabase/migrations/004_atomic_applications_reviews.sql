-- Migration 004: atomic apply + atomic review/rating (docs/07 Batch 3).
-- Run after 003. Mirrors the functions appended to supabase/schema.sql.

-- Insert application + increment applications_count atomically, re-checking
-- gig openness under a row lock (closes the check-then-insert TOCTOU).
-- Duplicate (gig_id, doer_id) raises unique_violation (23505) -> API maps to 409.
-- Non-open gig raises GIG_NOT_OPEN (P0001); missing gig raises GIG_NOT_FOUND (P0002).
create or replace function apply_to_gig(
  p_gig_id uuid,
  p_doer_id text,
  p_message text,
  p_bid int,
  p_days int
)
returns setof applications
language plpgsql
as $$
declare
  v_status text;
  v_row applications;
begin
  select status into v_status from gigs where id = p_gig_id for update;
  if not found then
    raise exception 'GIG_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_status <> 'open' then
    raise exception 'GIG_NOT_OPEN' using errcode = 'P0001';
  end if;

  insert into applications (gig_id, doer_id, message, bid, days, status)
  values (p_gig_id, p_doer_id, p_message, p_bid, p_days, 'applied')
  returning * into v_row;

  update gigs set applications_count = applications_count + 1 where id = p_gig_id;

  return next v_row;
  return;
end;
$$;

-- Insert review + recompute target rating atomically (no stale best-effort rollup).
-- Duplicate (gig_id, from_id) raises unique_violation (23505) -> API maps to 409.
create or replace function submit_review(
  p_gig_id uuid,
  p_from_id text,
  p_to_id text,
  p_stars int,
  p_comment text
)
returns setof reviews
language plpgsql
as $$
declare
  v_row reviews;
  v_avg numeric;
  v_count int;
begin
  insert into reviews (gig_id, from_id, to_id, stars, comment)
  values (p_gig_id, p_from_id, p_to_id, p_stars, p_comment)
  returning * into v_row;

  select round(avg(stars)::numeric, 2), count(*)
    into v_avg, v_count
    from reviews
   where to_id = p_to_id;

  update profiles
     set rating_avg = coalesce(v_avg, 5.0),
         rating = v_avg,
         rating_count = v_count
   where clerk_id = p_to_id;

  return next v_row;
  return;
end;
$$;
