# 07 — KaarYA Website MVP Architecture (v1, website-first)

> Supersedes the app-era assumptions in `docs/01-architecture.md` for the
> website MVP. No mobile app in scope. The website *is* the product.
> Backend audit (next step) checks every existing route against this doc;
> deviations get fixed to match it, not the other way round.
>
> Status 2026-12-10: B1 audit fixes (escrow/gigs/applications batches), B2 auth
> code, B3 core-loop UI, and B5 wallet code are complete (typecheck/build green,
> keyless-tolerant). B0 (user keys + schema apply) and B4 (live Razorpay test)
> pending user setup.

## 1. Product principle

One website where any verified student can **post** a small paid gig on
campus and any other student can **do** it — money held in escrow by
Razorpay until the poster approves the work.

- **Guest-open, auth-at-commitment.** Browsing, drafting a post, and drafting
  an application never require login. Login is demanded exactly at
  *Publish* / *Send application* (README principle: no dead-end login walls).
- **Student-only, college-attested.** Every account is a student profile.
  Poster and doer are roles a user takes per-gig, not account types.
  `profiles.type='org'` exists only as a future label; no org tables in v1.
- **Money never touches students directly.** Poster funds 100% of the
  accepted bid into Razorpay escrow on accept. Release pays the doer
  (minus **12% platform fee**) to their KaarYA wallet. Cash-out is a manual
  UPI withdrawal request in v1.
- **Links-only delivery in v1.** Deliverable = a URL (Drive/Behance/GitHub).
  Gig *post* photos are the one upload exception (Supabase Storage public
  bucket, server-mediated — see §9). No in-app chat in MVP (see §9 scope cut).

## 2. Backend stack (locked for MVP)

| Layer | Choice | Why / rules |
|---|---|---|
| App + API | **Next.js 15.5 App Router + TypeScript**, deployed on Vercel. Route Handlers under `app/api/` *are* the backend — no separate server. | One deploy, server components read DB directly, forms `fetch` the API. Split out only if chat/websockets/competing scale arrives post-MVP. |
| Database | **Supabase Postgres** (fresh project, `supabase/schema.sql`) | Single source of truth. All access from server code. |
| DB access | `lib/supabase-server.ts` — **service-role key, server-only**, bypasses RLS. `lib/supabase.ts` — anon client, public reads only, never writes. | Service-role key must never reach a `"use client"` file or `NEXT_PUBLIC_` var. RLS is deny-by-default (see §4.3). |
| Auth | **Clerk** (`@clerk/nextjs` 7, Core 3). `clerkMiddleware` protects non-public routes; handlers call `await auth()` / `await currentUser()`. | `profiles.clerk_id` (`user_xxx`) is the identity anchor everywhere. No custom JWT/password code. Email/phone OTP per Clerk dashboard config. |
| Payments | **Razorpay Orders API** (server-side) + Checkout (browser). Webhook verifies signature, marks `funded`. | Amounts stored in **INR ints** in DB; converted to paise only at the Razorpay boundary (`lib/escrow.ts: toPaise`). |
| Validation | **zod, single source** `lib/validators.ts` — same schemas in forms and handlers. | Every write validates with zod server-side; client validation is UX only. |
| Money rules | `lib/escrow.ts` — `PLATFORM_FEE_PCT = 12`, `MIN_BUDGET = 100`, order state-transition map. | Fee/payout math only here. |
| Styling | Tailwind 3.3.3 brutalist system (`app/globals.css`, `lib/theme.ts`), landing tokens `kaarya.*`. | Frontend detail; no backend impact. |
| Scheduled work | **Vercel Cron** (to build): daily auto-release sweep. | Guarded by `CRON_SECRET`. |
| Notifications | None in v1 beyond Clerk auth emails. Dashboard is pull-based. | Email/push post-MVP. |

### Explicitly not in the MVP backend
Separate API server, Redis/queues, websockets/chat, file-storage bucket,
search engine (Postgres `ilike` + category filter is enough), college-email
verification service, automated UPI payouts (withdrawals are manual ops).

## 3. System diagram

```
Browser (Next.js React)
  │
  ├─ Server Components ──anon reads──┐
  └─ Client forms ──fetch──► Route Handlers (app/api/*) ──service-role──► Supabase Postgres
                                  │   ├─ auth() ──► Clerk (JWT/session verify)
                                  │   ├─ Razorpay Orders API (create order, paise)
                                  │   └─ zod schemas (lib/validators.ts)
Razorpay ──webhook (HMAC verified)──► POST /api/orders/webhook ──► orders.status = funded
Vercel Cron ──daily, CRON_SECRET──► POST /api/cron/auto-release ──► release delivered > 7d
Clerk ──signup/signin (hosted components)──► profiles row lazy-created on first authed action
```

## 4. Data model (implemented by `supabase/schema.sql` — unchanged in MVP)

### 4.1 Tables

| Table | Grain | Key fields |
|---|---|---|
| `profiles` | 1 row per Clerk user | `clerk_id` PK, `name/email/avatar_url` (synced from Clerk), `college` (free-text v1), `bio`, `skills text[]`, `portfolio_links text[]`, `rating_avg/rating_count`, `gigs_done`, `total_earnings`, `wallet_balance` (INR), `is_verified`, `onboarding_complete`, `type student\|org` |
| `gigs` | 1 posted gig | `poster_id`, `executor_id` (set on funded), `title`, `category`, `budget ≥100 INR`, `deadline`, `description`, `skills[]`, `status`, `deliverable_url/note`, `revision_note`, `applications_count`, `views_count`, `payment_id`, `escrow_funded_at` |
| `applications` | 1 per (gig, doer) — `unique(gig_id, doer_id)` | `message`, `bid ≥100`, `days 1..60`, `status applied\|accepted\|rejected` |
| `orders` | escrow ledger, 1 per accepted application | `gig_id`, `application_id`, `poster_id`, `doer_id`, `amount` (=accepted bid), `fee` (12%), `payout` (=amount−fee), `status`, `razorpay_order_id` unique, `razorpay_payment_id`, `paid_at`, `released_at` |
| `reviews` | 1 per (gig, reviewer) — `unique(gig_id, from_id)` | `to_id`, `stars 1..5`, `comment`. Post-completion only. |
| `portfolio_entries` | proof row created on release | `user_id` (doer), `gig_id` |
| `withdrawals` | wallet cash-out request | `user_id`, `amount`, `upi_id`, `status pending\|processing\|completed\|failed` |

Money is **INR integer rupees** everywhere in DB; paise exists only in
Razorpay payloads. Min ₹100, max ₹1,00,000 per zod validators.

### 4.2 State machines (canonical — implementations must match)

```
gigs:        open ──funded──► in_progress ──deliver──► delivered ──approve+release──► completed
               │                  │                       │
               │                  └──cancel? (refund)     └──request revision──► revision_requested
               └──cancel──► cancelled                          revision_requested ──redeliver──► delivered
applications: applied ──accept+funded──► accepted        (all other applicants → rejected at funding)
orders:      created ──webhook paid──► funded ──release──► released
               └─payment failed──► failed          funded ──cancel/refund──► refunded
reviews:     (none) ──submit after completed──► exists (immutable in v1)
withdrawals: pending ──ops──► processing ──► completed | failed
```

`assigned` / `escrow_funded` in the DB enum are legacy mobile states — the
website MVP does not use them as primary states (audit step may map or drop).

### 4.3 Access control / RLS

- RLS enabled on all 7 tables, deny-by-default.
- Public `select` policies only for `profiles` and `gigs` (guest browsing).
- `applications`, `orders`, `reviews`, `portfolio_entries`, `withdrawals`:
  service-role only — every read/write goes through a Route Handler that
  checks ownership.
- RPCs (SECURITY DEFINER via service role): `increment_applications_count`,
  `add_user_earnings` (wallet + earnings + gigs_done on release),
  `deduct_user_balance` (wallet debit on withdrawal, guarded by balance ≥ amount).

### 4.4 Invariants the backend must enforce

1. One application per doer per gig (`unique` + handler check → 409).
2. Can't apply to your own gig; gig must be `open` to apply.
3. Poster-only: accept/fund, approve/release, request revision, cancel.
4. Executor-only: submit/redeliver deliverable.
5. Exactly one funded order per gig → acceptance is finalised **only** when
   the webhook marks `funded`: gig `in_progress`, `executor_id` set,
   accepted application `accepted`, all others `rejected`.
6. Release only from `funded` + gig `delivered`; credits
   `payout = amount − 12% fee` via `add_user_earnings`, creates
   `portfolio_entries` row, gig → `completed`.
7. Review only after release/completion, once per reviewer per gig;
   updates `rating_avg/rating_count` on the doer (and poster when poster is reviewed).
8. Profile gate: posting/applying requires `college` non-empty **and**
   ≥1 skill (`isProfileComplete`, `lib/profiles.ts`). Incomplete → `403`
   with the profile, client collects college+skills and retries.

## 5. API contract (target — audit aligns implementations to this)

All handlers: zod-validate → `auth()` (unless public) → ownership checks →
service-role DB work → JSON. Errors: `{error: string}` (400 validation may
return zod `flatten()`), `401` login required, `403` profile/ownership,
`404` not found, `409` conflict (duplicate/funded), `502` Razorpay failure.

| Method & path | Auth | Purpose |
|---|---|---|
| `GET /api/gigs?category=&search=&page=&limit=` | public | Open gigs, paginated (default 12, max 50), newest first |
| `POST /api/gigs` | Clerk + profile-complete | Publish gig from `gigSchema` → `201 {gig}` |
| `GET /api/gigs/[id]` | public | Gig detail |
| `PATCH /api/gigs/[id]` | Clerk + owner/executor | `gigUpdateSchema.action`: `deliver` (executor, sets `deliverable_url`), `request-revision` (poster + note), `cancel` (poster, refund flows), `start` (legacy) |
| `GET /api/applications?gig_id=` / `?mine=1` | Clerk | Poster lists applicants on own gig; doer lists own applications |
| `POST /api/applications` | Clerk + profile-complete | Apply (`applicationSchema`); checks own-gig/open/duplicate; increments `applications_count` |
| `POST /api/orders` | Clerk, poster only | Accept+fund: validates application belongs to poster’s gig & is `applied`, no live order; creates Razorpay order (paise) + `orders` row `created` |
| `POST /api/orders/webhook` | Razorpay signature | `payment.captured`/`order.paid` → verify HMAC → `funded` + §4.4.5 finalisation; idempotent on `razorpay_order_id` |
| `POST /api/orders/[id]/release` | Clerk, poster only | Approve delivered work → §4.4.6. Shared `releaseOrder()` also used by cron |
| `POST /api/orders/[id]/refund` | Clerk, poster only | Cancel before delivery → Razorpay refund → `refunded`, gig reopens or cancels per action |
| `GET/PATCH /api/profiles/me` | Clerk | Lazy-create name-only profile (GET); fill college/skills/bio/links (PATCH, `profileUpdateSchema`; sets `onboarding_complete` when college set) |
| `POST /api/reviews` | Clerk, gig participant | After completion (`reviewSchema`), once per gig |
| `POST /api/withdrawals` *(build in wallet phase)* | Clerk | Debit wallet via RPC, insert `pending` UPI request |
| `POST /api/cron/auto-release` *(build)* | `CRON_SECRET` | Release `delivered` gigs older than 7 days |

## 6. Request flows (how a student actually moves through it)

### 6.1 Poster journey — "I need a poster by tomorrow"
1. Lands on `/` → clicks **Post a gig** (`/post-gig`).
2. Guest: fills title/category/budget/deadline/description/skills.
   Draft auto-saves to `localStorage` (`kaarya:draft:gig`). No login yet.
3. **Publish** → not signed in → Clerk sign-up (email/phone OTP) →
   returns to `/post-gig` with draft intact.
4. Profile incomplete → inline step: college + skills (chips) →
   `PATCH /api/profiles/me`.
5. `POST /api/gigs` → `201`, gig `open`. Redirect `/dashboard/posted`.

### 6.2 Doer journey — "I edit reels, I need ₹800"
1. `/gigs` (guest) → filters (category, search, budget sort later) →
   `/gigs/[id]` detail: poster name/college/rating, budget, deadline,
   applicants count.
2. **Apply** → `/gigs/[id]/apply`: proposal message, bid ₹ (default =
   budget), days. Draft saves locally, same auth wall + profile gate.
3. `POST /api/applications` → gig `applications_count +1`.
   Track in `/dashboard/applied` (`applied → accepted/rejected`).

### 6.3 Escrow journey — the money moment
1. Poster opens `/dashboard/posted` → gig → applicant cards (bid, days,
   rating, college) → **Accept + Fund escrow ₹bid**.
2. Client calls `POST /api/orders` → server creates Razorpay order
   (paise), inserts `orders(created)`, returns Razorpay key/order id.
3. Browser Razorpay Checkout (UPI/card) → payment captured.
4. Razorpay webhook → signature verifies → server marks `funded`,
   gig `in_progress` + `executor_id`, application `accepted`,
   other applications `rejected`. (Checkout success UI is advisory;
   the webhook is truth. Dashboard polls/refreshes to funded state.)
5. Doer submits work in `/dashboard/applied` → `PATCH /api/gigs/[id]`
   `{action:"deliver", deliverable_url}` → gig `delivered`.
6. Poster reviews the link → **Approve + Release**:
   `POST /api/orders/[id]/release` → `released`, fee 12% kept,
   `payout` credited to doer wallet (`add_user_earnings`), portfolio
   entry created, gig `completed`. Both leave a review.
   **Request revision** instead loops step 5 with a note.
   No action for 7 days after delivery → cron auto-releases.

### 6.4 Wallet journey
Doer sees `wallet_balance` on dashboard → **Withdraw** (UPI id + amount)
→ balance debited, `withdrawals(pending)` → ops pays manually in
Razorpay/UPI → marks `completed` (or `failed` + refund balance). v1 manual.

## 7. Frontend route map (canonical, website)

```
Public:      /  /gigs  /gigs/[id]  /talent  /sign-in/[[...sign-in]]  /sign-up/[[...sign-up]]
Guest-draft: /post-gig  /gigs/[id]/apply        (localStorage drafts, auth at submit)
Authed:      /onboarding (profile completion)  /dashboard/posted  /dashboard/applied
Legacy:      /browse → /gigs · /org/post-gig → /post-gig · /org → /dashboard/posted (redirects)
```

Server Components default; `"use client"` only for forms, drafts, checkout
trigger, and interactive landing widgets. No client-side DB writes, ever.

## 8. Env / setup sequence

```
NEXT_PUBLIC_SUPABASE_URL            fresh project ref URL
NEXT_PUBLIC_SUPABASE_ANON_KEY       public reads (profiles/open gigs)
SUPABASE_SERVICE_ROLE_KEY           server-only writes (Route Handlers)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY   Clerk app (pk_…)
CLERK_SECRET_KEY                    server auth()
NEXT_PUBLIC_RAZORPAY_KEY_ID         browser checkout (test mode first)
RAZORPAY_KEY_SECRET                 server order creation
RAZORPAY_WEBHOOK_SECRET             webhook HMAC verification
CRON_SECRET                         auto-release guard
```

Setup order: create Supabase project → run `schema.sql` in SQL editor →
Clerk app (email/phone OTP) → Razorpay test-mode keys + webhook URL →
fill `.env.local` (gitignored) → restart dev → B-phases below.

## 9. MVP scope cut

**In:** landing (done), auth, profile completion, post/apply with guest
drafts, browse/detail/talent reads, gig post photos (Supabase Storage
`gig-photos` public bucket, server-mediated upload, max 4 × 5MB), escrow
fund→deliver→release/refund,
reviews, portfolio-on-release, wallet balance + manual withdrawals,
auto-release cron.

**Out (post-MVP):** in-app chat — landing copy describes it, MVP ships
without (coordination via dashboard notes/contact exchange);
deliverable file uploads; college-email verification (free-text college v1);
automated payouts; notifications; org accounts beyond `type` label.

## 10. Build phases against this architecture

| Phase | Work | Exit criteria |
|---|---|---|
| B0 Setup | Keys in `.env.local`, `schema.sql` applied, both dashboards clean | App boots with keys; `list_tables` shows 7 tables |
| B1 Backend audit | 3 agents check routes vs §4–5; fix list approved | Written gaps, no silent behaviour changes |
| B2 Auth | `ClerkProvider`, sign-in/up catch-all pages, `/onboarding`, header auth state | Signup → profile-complete → can POST |
| B3 Core loop UI | `/post-gig`, `/gigs`, `/gigs/[id]`, apply, `/talent`, dashboards wired to API | Guest draft → signup → publish gig → apply, with test accounts |
| B4 Escrow test | Razorpay test mode + webhook (local tunnel), deliver/revision/release/refund, cron | ₹100-test gig end-to-end; fee math verified in DB |
| B5 Wallet | Withdraw request UI + ops sheet/process | Balance debits/credits reconcile with `orders` |
