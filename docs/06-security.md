# 06 — Security

## Auth (Clerk fresh app)
- `middleware.ts`: public `/, /gigs*, /talent*, /browse*, /sign-in*, /sign-up*, /api/orders/webhook`. All else `auth().protect()`.
- Route Handlers: `const { userId } = await auth(); if (!userId) 401`.
- `profiles.clerk_id` = Clerk `userId`. Create on first signup (TODO webhook or lazy insert).

## DB (RLS)
- Enabled on all tables. `profiles,gigs` SELECT open to anon (guest browse). No anon policies on `applications,reviews,orders`.
- Writes only via service-role in API after ownership checks (`poster_id == userId`, `canTransition`).
- `SUPABASE_SERVICE_ROLE_KEY` server-only. Never `NEXT_PUBLIC_`. `supabase-server.ts` never imported in `"use client"` files.

## Payments
- Webhook HMAC-SHA256 verify (`order|payment` + `RAZORPAY_KEY_SECRET`). 400 on bad sig. Idempotent.
- Amounts: INR int in DB, paise only at Razorpay boundary (`toPaise`).
- Release/refund check `poster_id == userId` + valid transition. No client-side amount math.

## Secrets
`.env.local` (never commit): Supabase URL/anon/service, Clerk publishable/secret, Razorpay key_id/secret. See `.env.example`.

## PR checklist
- [ ] Auth checked every POST/PATCH? Ownership + transition checked?
- [ ] Zod validated server-side? No trust in client?
- [ ] No service key in client bundle? (`grep SUPABASE_SERVICE_ROLE_KEY app components` = only `lib/supabase-server.ts` + API)
- [ ] Guest pages still public? Webhook still public?
- [ ] `npm.cmd run typecheck` green?
