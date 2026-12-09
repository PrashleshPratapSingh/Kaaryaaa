# 03 — API (built, mobile parity)

Base: Route Handlers. Auth `auth()+currentUser()`. DB `createServerClient()` service-role. Validate `lib/validators.ts`. Helpers `lib/profiles.ts` (lazy name-only), `lib/gigs.ts` (transitions), `lib/escrow.ts` (fee/paise).

## Profiles
- `GET /api/profiles/me` — lazy-create row (Clerk name/email/avatar), return profile. Page fills college/skills later.
- `PATCH /api/profiles/me` — `profileUpdateSchema` (name/college/bio/skills 0..10/links). Sets `onboarding_complete=true` when college set. 401/400.

## Gigs
- `GET /api/gigs?category=&search=&page=&limit=` — public, `open` only, paginated 12, `total`. Guest-open.
- `POST /api/gigs` — profile-gated: 403 if no college/skills with profile. Validates `gigSchema` (title≤120, budget≥100 INR) + `normalizeCategory`. Insert `open`.
- `GET /api/gigs/[id]` — public detail.
- `PATCH /api/gigs/[id] {action}` — `cancel` (poster, →cancelled), `start` (doer assigned/escrow_funded→in_progress), `deliver` (doer + url/note →delivered), `request-revision` (poster + note delivered→revision_requested). Enforces `canMoveGig`.

## Applications (single-pick)
- `GET /api/applications?gig_id=` — poster-only list. `GET ?mine=1` — doer list with gig join.
- `POST /api/applications` — no self-apply 403, open-only 400, dup 409, lazy profile, `increment_applications_count` RPC fire-and-forget. 201.

## Orders (escrow, 12% fee)
- `POST /api/orders {gig_id,application_id}` — poster, gig open, app applied. `amount=bid, fee=12%, payout`. 409 if funded. Razorpay order (paise) + insert `created` + gig `assigned+executor`, winner `accepted` rest `rejected`. Returns `{order, razorpayOrder, keyId}`.
- `POST /api/orders/webhook {order_id,payment_id,signature}` — public, HMAC verify, `created→funded` idempotent + `paid_at`, gig `escrow_funded+payment_id+time`.
- `POST /api/orders/[id]/release` — poster, gig in delivered/escrow_funded/in_progress, `funded→released`, gig `completed`, `add_user_earnings(payout)` (rollback to delivered on fail), `portfolio_entries` insert.
- `POST /api/orders/[id]/refund` — poster, `funded→refunded`, gig open, apps applied. Razorpay refund manual v1.

## Reviews (post-release)
- `POST /api/reviews {gig_id,stars 1..5,comment}` — gig must be `completed`, reviewer poster/doer, `to_id` = other side. 409 dup. Rollup `rating_avg/count` best-effort.
