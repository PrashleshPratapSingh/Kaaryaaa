-- Migration 003: escrow hardening (docs/07 Batch 1).
-- Run after schema.sql / 002. Idempotent for fresh DBs (schema.sql already includes these).
-- NOTE: if portfolio_entries already has duplicate (user_id, gig_id) rows, delete dupes first,
-- otherwise the unique index creation will fail.

alter table gigs add column if not exists delivered_at timestamptz;
alter table orders add column if not exists razorpay_refund_id text;

-- Exactly one live (created/funded) order per gig — DB backstop for double-funding races.
create unique index if not exists orders_one_live_per_gig_idx
  on orders (gig_id)
  where status in ('created', 'funded');

-- One portfolio proof row per user per gig.
create unique index if not exists portfolio_user_gig_uidx
  on portfolio_entries (user_id, gig_id);

-- Atomic rating recompute (used by POST /api/reviews).
create or replace function recompute_user_rating(user_id text)
returns void as $$
  update profiles set
    rating_avg = coalesce((select round(avg(stars)::numeric, 2) from reviews where to_id = user_id), 5.0),
    rating_count = (select count(*) from reviews where to_id = user_id)
  where clerk_id = user_id;
$$ language sql;
