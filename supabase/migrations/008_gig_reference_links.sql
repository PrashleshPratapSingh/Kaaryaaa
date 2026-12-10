-- Migration 008: gig reference links (docs/07 P1 / M7 links-only).
-- Brief/asset URLs a poster shares with applicants (Drive/docs). Deliverable
-- file uploads remain post-MVP. Run after 007, or use updated schema.sql.

alter table public.gigs add column if not exists reference_links text[] default '{}';
