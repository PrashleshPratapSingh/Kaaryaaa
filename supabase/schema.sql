-- KaarYA web independent v1 — fresh Supabase project. Run in SQL editor.
-- Student-to-student intra-university. Ported from mobile KaarYA-main/supabase/schema.sql
-- + web escrow fee (12%). Money stored in INR (campus-small), paise only at Razorpay boundary.

create extension if not exists "pgcrypto";

-- 1. profiles: one row per Clerk user (clerk_id = user_xxx). Lazy-created on first auth.
-- name = Clerk display name, rest filled later on profile page.
create table if not exists profiles (
  clerk_id text primary key,
  name text,
  email text,
  avatar_url text,
  college text,                 -- campus name, free-text v1 (mobile: university)
  bio text default '',
  skills text[] default '{}',
  portfolio_links text[] default '{}',
  rating numeric default 0,     -- legacy compat
  rating_avg numeric(3,2) default 5.0,
  rating_count int default 0,
  gigs_done int default 0,
  total_earnings int default 0, -- INR
  wallet_balance int default 0, -- INR
  is_verified boolean default false,
  onboarding_complete boolean default false,
  type text default 'student' check (type in ('student','org')),
  org_name text,
  created_at timestamptz default now()
);

-- 2. gigs — copied from mobile gigs (client_id->poster_id, executor_id added)
create table if not exists gigs (
  id uuid primary key default gen_random_uuid(),
  poster_id text references profiles(clerk_id) on delete cascade not null,
  executor_id text references profiles(clerk_id),
  title text not null,
  category text not null,
  budget int not null check (budget >= 100), -- INR, campus-small
  deadline date not null,
  description text not null,
  skills text[] default '{}',
  photos text[] default '{}',
  reference_links text[] default '{}',
  status text default 'open' check (status in ('open','assigned','escrow_funded','in_progress','delivered','revision_requested','completed','cancelled')),
  deliverable_url text,
  delivery_note text,
  revision_note text,
  applications_count int default 0,
  views_count int default 0,
  payment_id text,
  escrow_funded_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz default now()
);
create index if not exists gigs_status_created_idx on gigs(status, created_at desc);
create index if not exists gigs_poster_idx on gigs(poster_id);
create index if not exists gigs_executor_idx on gigs(executor_id);
create index if not exists gigs_category_idx on gigs(category);

-- 3. applications: one per (gig, doer). Mobile: gig_applications worker_id pending|accepted|rejected.
create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  gig_id uuid references gigs(id) on delete cascade not null,
  doer_id text references profiles(clerk_id) on delete cascade not null,
  message text not null,
  bid int not null check (bid >= 100), -- INR
  days int not null check (days between 1 and 60),
  status text default 'applied' check (status in ('applied','accepted','rejected')),
  created_at timestamptz default now(),
  unique(gig_id, doer_id)
);
create index if not exists applications_gig_idx on applications(gig_id);
create index if not exists applications_doer_idx on applications(doer_id);

-- 4. reviews: post-release only, one per (gig, from). Mobile had no table — web addition.
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  gig_id uuid references gigs(id) on delete cascade not null,
  from_id text references profiles(clerk_id) on delete cascade not null,
  to_id text references profiles(clerk_id) on delete cascade not null,
  stars int check (stars between 1 and 5) not null,
  comment text,
  created_at timestamptz default now(),
  unique(gig_id, from_id)
);

-- 5. orders: escrow ledger. One funded order per gig. Web UUID + 12% fee (mobile: Razorpay id PK, no fee).
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  gig_id uuid references gigs(id) on delete cascade not null,
  application_id uuid references applications(id) on delete cascade not null,
  poster_id text references profiles(clerk_id) on delete cascade not null,
  doer_id text references profiles(clerk_id) on delete cascade not null,
  amount int not null check (amount >= 100), -- INR accepted bid
  fee int not null default 0,                -- 12%
  payout int not null default 0,             -- amount - fee
  status text default 'created' check (status in ('created','funded','released','refunded','failed')),
  razorpay_order_id text unique,
  razorpay_payment_id text,
  razorpay_refund_id text,
  created_at timestamptz default now(),
  paid_at timestamptz,
  released_at timestamptz
);
create index if not exists orders_gig_idx on orders(gig_id);

-- 6. portfolio_entries: created on release (copied from mobile)
create table if not exists portfolio_entries (
  id uuid primary key default gen_random_uuid(),
  user_id text references profiles(clerk_id) on delete cascade not null,
  gig_id uuid references gigs(id) on delete set null,
  created_at timestamptz default now()
);
create index if not exists portfolio_user_idx on portfolio_entries(user_id);

-- 7. withdrawals: UPI cashout (copied from mobile, INR)
create table if not exists withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id text references profiles(clerk_id) on delete cascade not null,
  amount int not null check (amount > 0),
  upi_id text not null,
  status text default 'pending' check (status in ('pending','processing','completed','failed')),
  created_at timestamptz default now(),
  completed_at timestamptz
);
create index if not exists withdrawals_user_idx on withdrawals(user_id);
create index if not exists withdrawals_status_idx on withdrawals(status);

-- RPCs (copied from mobile, adapted to profiles/gigs table names)
create or replace function increment_applications_count(gig_id uuid)
returns void as $$
  update gigs set applications_count = applications_count + 1 where id = gig_id;
$$ language sql;

create or replace function add_user_earnings(user_id text, amount int)
returns void as $$
  update profiles set
    wallet_balance = wallet_balance + amount,
    total_earnings = total_earnings + amount,
    gigs_done = gigs_done + 1
  where clerk_id = user_id;
$$ language sql;

create or replace function deduct_user_balance(user_id text, amount int)
returns boolean
language sql
as $$
  with upd as (
    update profiles
       set wallet_balance = wallet_balance - amount
     where clerk_id = user_id
       and wallet_balance >= amount
    returning clerk_id
  )
  select count(*) > 0 from upd;
$$;

-- RLS: deny-by-default, writes go through service-role in Route Handlers.
alter table profiles enable row level security;
alter table gigs enable row level security;
alter table applications enable row level security;
alter table reviews enable row level security;
alter table orders enable row level security;
alter table portfolio_entries enable row level security;
alter table withdrawals enable row level security;

-- Public read for marketplace browsing (guest-open).
drop policy if exists "public read profiles" on profiles;
create policy "public read profiles" on profiles for select to anon, authenticated using (true);
drop policy if exists "public read open gigs" on gigs;
create policy "public read open gigs" on gigs for select to anon, authenticated using (true);
-- applications / reviews / orders / portfolio / withdrawals: service-role only.

-- Escrow hardening (docs/07 Batch 1; mirrors migrations/003_escrow_hardening.sql):
-- exactly one live (created/funded) order per gig, one portfolio row per user+gig.
create unique index if not exists orders_one_live_per_gig_idx
  on orders (gig_id)
  where status in ('created', 'funded');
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

-- Atomic apply: lock gig row, re-check open, insert application, increment count.
-- Duplicate raises 23505 (-> 409); non-open raises GIG_NOT_OPEN; missing gig GIG_NOT_FOUND.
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

-- Atomic review: insert + rating recompute in one transaction.
-- Duplicate raises 23505 (-> 409).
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

-- Pin search_path on all RPCs (Supabase advisor 0011; mirrors migrations/006).
alter function public.increment_applications_count(uuid) set search_path = public;
alter function public.add_user_earnings(text, int) set search_path = public;
alter function public.deduct_user_balance(text, int) set search_path = public;
alter function public.recompute_user_rating(text) set search_path = public;
alter function public.apply_to_gig(uuid, text, text, int, int) set search_path = public;
alter function public.submit_review(uuid, text, text, int, text) set search_path = public;

-- Gig photos (migration 007): public bucket, read-only public policy.
-- Uploads are server-mediated via service role (POST /api/uploads/gig-photos).
insert into storage.buckets (id, name, public)
values ('gig-photos', 'gig-photos', true)
on conflict (id) do nothing;
drop policy if exists "gig photos public read" on storage.objects;
create policy "gig photos public read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'gig-photos');
