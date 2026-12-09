# 01 — Architecture

## Goal
One campus link where any student can post a small gig and any student can do it.
Independent from mobile: fresh Supabase + fresh Clerk. No shared tables.

## Stack (locked v1)
- **Next.js 14.2 App Router + TS** — frontend + API in one deploy (Vercel).
- **Supabase Postgres (new project)** — 5 tables, RLS deny-by-default.
- **Clerk (new app)** — `userId` = `profiles.clerk_id`. Phone/email OTP for India.
- **Razorpay** — escrow only. Order on accept, hold, release on approve.
- **Tailwind 3.3.3** — brutalist: `#FFE500`, 3px black, `4px hard shadow`. See `lib/theme.ts`, `app/globals.css`.
- **zod** — single validation source in `lib/validators.ts`.

## Repo map
```
app/page.tsx                    # landing
app/browse/page.tsx             # legacy talent list (to merge into /talent)
app/org/page.tsx                # legacy dashboard placeholder
app/org/post-gig/page.tsx       # post form (client, alert-only — to replace)
app/api/orders/route.ts         # POST fund on accept
app/api/orders/webhook/route.ts # POST verify -> funded
app/api/orders/[id]/release/route.ts # POST approve -> released
app/api/orders/[id]/refund/route.ts  # POST cancel -> refunded
components/Button.tsx, Header.tsx, EscrowActions.tsx
lib/supabase.ts                 # browser anon client
lib/supabase-server.ts          # service-role, server-only
lib/validators.ts               # gig/application/createOrder zod
lib/escrow.ts                   # fee 12%, paise, transitions
lib/theme.ts                    # canonical colors
middleware.ts                   # Clerk: public /, /gigs, /talent, /browse, /sign-in, /sign-up, webhook
supabase/schema.sql             # run once
docs/                           # you are here
```

Rules for scale (10+ devs):
1. Server Components by default. `"use client"` only in forms + `EscrowActions`.
2. No client DB writes. Forms → `fetch(/api/...)` → zod + Clerk + service-role.
3. One feature = one owner. Share only via `lib/` + `components/`.
4. No new top-level folders. No `organizations` table — use `profiles.type='org'`.
5. Every PR: paginated reads, zod reused, auth checked, guest view still works, `npm.cmd run typecheck` green.

## Request flows
```
Browse (guest): Server Component --anon--> supabase gigs (limit 12, ISR 60s)
Post (guest draft): form -> localStorage -> Publish -> Clerk -> POST /api/gigs (TODO) -> insert
Apply: POST /api/applications (TODO) {gig_id,message,bid} -> checks
Fund: EscrowActions -> POST /api/orders -> Razorpay.orders.create (paise) -> insert orders created -> gig in_progress + app accepted
Pay: Razorpay Checkout (frontend, keyId) -> POST /api/orders/webhook {order_id,payment_id,signature} -> HMAC verify -> funded
Release: POST /api/orders/[id]/release -> funded->released, gig completed, gigs_done+1
Refund: POST /api/orders/[id]/refund -> funded->refunded, gig open
```

## Env
```
NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY (server only)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY / CLERK_SECRET_KEY
NEXT_PUBLIC_RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET / RAZORPAY_WEBHOOK_SECRET (optional)
```

## What’s missing (intentional)
- `POST /api/gigs`, `POST /api/applications` not yet built — current `/org/post-gig` is alert-only.
- No uploads (links only), no chat (WhatsApp field), no auto-release cron, no college-email verify.
- `/gigs`, `/talent`, `/dashboard` routes not yet built — `/org`, `/browse` are placeholders.
