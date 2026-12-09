# 02 — Database

Run `supabase/schema.sql` once in fresh Supabase SQL editor. Existing DBs: run `supabase/migrations/001_add_profile_name.sql` then `002_mobile_parity.sql`.
Copied from mobile `KaarYA-main/supabase/schema.sql` + web fee (12%) + reviews.

## ER (text)
```
profiles (clerk_id PK) 1--N gigs (poster_id)
profiles 1--N gigs (executor_id)
profiles 1--N applications (doer_id)
gigs 1--N applications + 1--N orders + 1--N reviews + 1--N portfolio_entries
applications 1--1 orders
profiles 1--N withdrawals, 1--N portfolio_entries
```

## Tables

### profiles — lazy-created (name only), fill college/skills later
```sql
clerk_id PK, name, email, avatar_url, college, bio, skills text[], portfolio_links text[],
rating_avg 5.0, rating_count 0, gigs_done 0, total_earnings INR, wallet_balance INR,
is_verified false, onboarding_complete false, type student|org
```

### gigs — mobile lifecycle
```sql
id uuid PK, poster_id FK, executor_id FK nullable,
title<=120, category, budget>=100 INR, deadline date, description<=5000, skills[0..10],
status open|assigned|escrow_funded|in_progress|delivered|revision_requested|completed|cancelled,
deliverable_url, delivery_note, revision_note, applications_count, views_count,
payment_id, escrow_funded_at
```

### applications — single-pick
```sql
id uuid PK, gig_id FK, doer_id FK, message, bid>=100 INR, days 1..60,
status applied|accepted|rejected, unique(gig_id,doer_id)
```

### reviews — post-release only
```sql
id uuid PK, gig_id FK, from_id FK, to_id FK, stars 1..5, unique(gig_id,from_id)
```

### orders — escrow, 12% fee (mobile had no fee)
```sql
id uuid PK, gig_id FK, application_id FK, poster/reward FK,
amount=bid INR, fee=12%, payout=amount-fee,
status created|funded|released|refunded|failed,
razorpay_order_id unique, razorpay_payment_id, paid_at, released_at
```

### portfolio_entries / withdrawals (mobile parity)
```sql
portfolio_entries(id, user_id FK, gig_id FK null, created_at) — on release
withdrawals(id, user_id FK, amount>0 INR, upi_id, status pending|processing|completed|failed)
```

### RPCs (mobile parity, adapted)
```sql
increment_applications_count(gig_id) — gigs.applications_count+1
add_user_earnings(user_id, amount INR) — wallet+total+gigs_done+1
deduct_user_balance(user_id, amount) — guarded wallet>=amount
```

## State machines (mobile ALLOWED_TRANSITIONS, lib/gigs.ts)
- `gigs`: `open→assigned(client)` → `escrow_funded(system)` → `in_progress(executor)` → `delivered(executor)` → `revision_requested(client)` → `delivered` → `completed(system)`, `cancelled` from open/assigned/in_progress.
- `applications`: `applied→accepted|rejected` on fund.
- `orders`: `created→funded→released|refunded`.

## RLS
Enabled all 7. `profiles,gigs` SELECT open to anon (guest browse). Rest service-role only.
