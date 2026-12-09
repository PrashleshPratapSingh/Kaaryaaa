-- Migration for existing DBs: port mobile logic (executor, counts, notes, wallet, portfolio, RPCs).
-- Run after supabase/schema.sql if you already created tables.

alter table profiles add column if not exists email text;
alter table profiles add column if not exists avatar_url text;
alter table profiles add column if not exists bio text default '';
alter table profiles add column if not exists wallet_balance int default 0;
alter table profiles add column if not exists total_earnings int default 0;
alter table profiles add column if not exists rating_avg numeric(3,2) default 5.0;
alter table profiles add column if not exists rating_count int default 0;
alter table profiles add column if not exists onboarding_complete boolean default false;
alter table profiles add column if not exists is_verified boolean default false;

alter table gigs add column if not exists executor_id text references profiles(clerk_id);
alter table gigs add column if not exists skills text[] default '{}';
alter table gigs add column if not exists applications_count int default 0;
alter table gigs add column if not exists views_count int default 0;
alter table gigs add column if not exists delivery_note text;
alter table gigs add column if not exists revision_note text;
alter table gigs add column if not exists payment_id text;
alter table gigs add column if not exists escrow_funded_at timestamptz;
-- widen status check to mobile lifecycle
alter table gigs drop constraint if exists gigs_status_check;
alter table gigs add check (status in ('open','assigned','escrow_funded','in_progress','delivered','revision_requested','completed','cancelled'));

alter table orders add column if not exists paid_at timestamptz;

create table if not exists portfolio_entries (
  id uuid primary key default gen_random_uuid(),
  user_id text references profiles(clerk_id) on delete cascade not null,
  gig_id uuid references gigs(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id text references profiles(clerk_id) on delete cascade not null,
  amount int not null check (amount > 0),
  upi_id text not null,
  status text default 'pending' check (status in ('pending','processing','completed','failed')),
  created_at timestamptz default now(),
  completed_at timestamptz
);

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
returns void as $$
  update profiles set wallet_balance = wallet_balance - amount
  where clerk_id = user_id and wallet_balance >= amount;
$$ language sql;
