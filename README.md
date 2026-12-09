# KaarYA Web — Student-to-Student Gigs (Inside Your University)

> Web-only, independent backend. Small gigs inside campus: any student hires, any student does.
> Same brutalist UI (`#FFE500` + black 3px + hard shadow).
>
> **Full docs:** [`docs/`](docs/README.md) — start with [architecture](docs/01-architecture.md), [database](docs/02-database.md), [api](docs/03-api.md), [workflows](docs/04-workflows.md), [frontend](docs/05-frontend.md), [security](docs/06-security.md).

## 1. What is KaarYA?

KaarYA is a micro-gig marketplace **inside one university**.

* **Problem:** Need a poster by tomorrow, a reel edit, a bug fix, notes — but Instagram DMs + UPI advance = scam / no proof.
* **Solution:** One campus link: post in 2 min → juniors/seniors bid in 48h → money held in escrow → approve → portfolio proof.
* **Size:** Small, ₹100–₹5,000. Design, video, code, content. Face-to-face delivery in hostel/class possible.

There is **no fixed "org vs student" role**. Every user is a `Student` on same campus:

* **Poster** = hiring (you post).
* **Doer** = earning (you apply).
* Same person posts on Monday, earns on Friday.

> **Org placeholder:** clubs/fests are just `profiles.type='org'` later. No separate tables in v1.

## 2. How do people use it? (Simple v1 workflow)

Principle you chose: **Everything open.** Guest can see everything and even start drafts. Login only hits at the moment of value.

### Guest (logged-out) — can do everything except commit

1. Open `/` → see what KaarYA is, categories, how it works.
2. `/gigs` → browse all open gigs, search/filter (no login).
3. `/gigs/[id]` → see full detail: budget, deadline, poster, applicants count.
4. `/talent` → browse student profiles + past work.
5. Click `Post a gig` → fill full form, saved to `localStorage`. No block.
6. Click `Apply` on a gig → write proposal + bid + timeline, saved to `localStorage`. No block.
7. Hit `Publish / Send application` → **auth wall here** → Clerk signup → auto-create `profiles` row → auto-submit saved draft.

No dead-ends. Guest never sees a blank "login required" page.

### Logged-in Student (non-guest) — 6 steps with escrow

```
POST -> APPLY -> ACCEPT+FUND -> DELIVER -> APPROVE+RELEASE
```

1. **POST:** `/post-gig` → title, category, budget, deadline, description + links. Status `open`.
2. **APPLY:** Doer sends 1 application per gig: `message + bid_₹ + days`. Status `applied`.
3. **ACCEPT+FUND:** Poster in `/dashboard/posted` clicks `Accept + Fund escrow` (`<EscrowActions/>`) → `POST /api/orders` creates Razorpay order for `bid` amount → pay → webhook marks `funded`. Gig → `in_progress`, others → `rejected`.
4. **DELIVER:** Doer submits `deliverable_url` (Drive/Behance/GitHub link). No upload in v1, no in-app chat — share WhatsApp/hostel room in dashboard.
5. **APPROVE+RELEASE:** Poster clicks `Approve + Release` → `POST /api/orders/[id]/release` → `funded → released`, fee 12% cut, doer payout recorded. Gig → `completed`.
6. **REVIEW:** Both leave 1 review → Doer `/talent` auto-updates.

Money: **Razorpay escrow, pay on accept.** Poster funds 100% of accepted `bid`. Held as `orders.status=funded`. Release on approve (minus 12%), auto-release after 7 days (cron v1.5). Full refund if cancelled while `open` or before funding (`POST /api/orders/[id]/refund`).

### State machine (only this in v1)

* `gigs.status`: `open → in_progress → completed | cancelled`
* `applications.status`: `applied → accepted | rejected`
* `orders.status`: `created → funded → released | refunded`, `created → failed`
* Rules: can't apply to own gig, 1 app per gig, only poster can fund/release/refund.

## 3. Run it

```bash
cd kaarya-web
npm install
cp .env.example .env.local # fill fresh keys, NOT mobile keys
npm run dev
```

Open http://localhost:3000

Env (all fresh, independent):

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY= # server only
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY= # fresh Clerk app
CLERK_SECRET_KEY=
NEXT_PUBLIC_RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
```

Run `supabase/schema.sql` once in your fresh Supabase SQL editor. Then `npm install && npm run dev`.

## 4. Architecture you must follow (for scale + many contributors)

Goal: 10+ people can ship in parallel without stepping on each other.

### Stack (locked for v1)

* **Frontend+API:** Next.js 14 App Router + TS. No separate server. Deploy Vercel.
* **DB+Storage:** Fresh Supabase Postgres (new project). No shared tables with mobile.
* **Auth:** Fresh Clerk app. Clerk `userId` → `profiles.clerk_id`. Supabase RLS trusts server key for writes, anon key for public reads.
* **Validation:** `zod` on both client + Route Handler.
* **Style:** Tailwind 3.3.3 only. Use `.brutal-card/.brutal-btn/.brutal-input` from `app/globals.css`. No new colors. Brand in `lib/theme.ts`.

### Repo map (do not invent new top-level folders)

```
app/
  (public)/        # guest-open: page.tsx, gigs/, talent/, gigs/[id]/
  (auth)/          # sign-in/, sign-up/ (Clerk)
  post-gig/        # draft form (works for guest, localStorage)
  gigs/[id]/apply/ # draft form
  dashboard/       # logged-in only: posted/, applied/
  api/
    gigs/route.ts
    applications/route.ts
    orders/route.ts            # POST fund on accept (Razorpay order + DB)
    orders/webhook/route.ts    # Razorpay signature -> funded
    orders/[id]/release/route.ts # POST approve -> released + gig completed
    orders/[id]/refund/route.ts  # POST cancel -> refunded + gig reopened
components/
  Button.tsx, Header.tsx, EscrowActions.tsx — dumb + client actions only
lib/
  supabase.ts      # browser (anon)
  supabase-server.ts # service-role (API only!)
  validators.ts    # zod shared
  escrow.ts        # fee 12%, paise, transitions
  theme.ts
supabase/schema.sql # 5 tables + RLS, run once
```

Rules:

1. **Server Components by default.** `"use client"` only in `components/forms/*` + `post-gig/apply` pages.
2. **No direct DB writes from client.** Forms call `fetch('/api/...')`. API validates with zod + Clerk + writes with service-role. Reads can use browser client (public gigs/talent are `SELECT` open).
3. **One feature = one folder + one owner.** e.g. Team Gigs owns `api/gigs/* + GigCard`. No cross-imports except `lib/` + `components/ui/`.
4. **No org tables.** If you need orgs, add `profiles.type='org'` + `profiles.org_name`. Don't create `organizations`.

### Request flow (campus-small + escrow)

```
Guest draft (localStorage) -> Clerk signup (college email later) -> POST /api/gigs
Browse: Server Component, anon key, paginated 12, ISR 60s, filter by college/category
Apply: POST /api/applications {gig_id, message, bid} -> no self-apply, no duplicate
Fund: POST /api/orders {gig_id, application_id} -> Razorpay order (paise) -> pay -> webhook funded -> gig in_progress
Release: POST /api/orders/[id]/release (poster only) -> released, gig completed, gigs_done+1
Refund: POST /api/orders/[id]/refund -> refunded, gig back to open
```

### DB v1 (5 tables — run `supabase/schema.sql`)

```sql
profiles(clerk_id pk, college text, skills text[], rating numeric, gigs_done int, type student|org);
gigs(id uuid, poster_id, title, category, budget>=100, deadline, status open|in_progress|completed|cancelled);
applications(id uuid, gig_id, doer_id, message, bid, days, status applied|accepted|rejected, unique(gig_id,doer_id));
reviews(id uuid, gig_id, from_id, to_id, stars 1-5, unique(gig_id,from_id));
orders(id uuid, gig_id, application_id, poster_id, doer_id, amount, fee 12%, payout, status created|funded|released|refunded|failed, razorpay_order_id unique);
```

RLS:

* `profiles, gigs`: `SELECT` open to `anon`, `INSERT/UPDATE` via service-role only (API checks `poster_id = auth clerk_id`).
* `applications, reviews`: `SELECT` only if you are poster or doer (enforce in API, keep RLS deny-all + service-role bypass).
* Never expose `SUPABASE_SERVICE_ROLE_KEY` to client.

Pagination: `?page&limit=12`, order `created_at desc`. Index `(status, created_at)`.

### Scalability checklist for PRs

* [ ] Server Component? Paginated? No `select *` without limit?
* [ ] Zod schema in `lib/validators.ts` reused in UI + API?
* [ ] Auth checked via Clerk in every `POST/PATCH`?
* [ ] Guest can still view page? Draft survives reload?
* [ ] Brutalist classes only? `npm run typecheck + lint` passes?

## 5. What is NOT in v1 (on purpose for campus-small)

* No file uploads (links only: Drive/Behance/GitHub).
* No in-app chat (WhatsApp/hostel-room field in dashboard).
* No college-email verification yet (self-declared `college`, verify in v1.5).
* No auto-release cron yet (manual release, auto after 7 days in v1.5).
* No separate org dashboard — `/dashboard/posted` covers clubs too.

## 6. Roadmap

* **v1 (now):** Browse open + post/apply drafts + Clerk wall at commit + Razorpay escrow fund/release/refund + reviews.
* **v1.5:** College-email check, campus filter, Storage thumbnails, auto-release cron, Razorpay refunds auto.
* **v2:** In-app messages, disputes, `type='org'` club pages, talent search.

---

Built with 💛 for Indian students · KaarYA web independent v1.
