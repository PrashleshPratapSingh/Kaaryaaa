# 04 — Workflows

Campus-small: same university, in-person possible, small tickets.

## Guest (logged-out) — everything open except commit
1. `/` → what/why/how, CTAs.
2. `/gigs` → list open (filter category/college later). `/gigs/[id]` → detail + applicants count.
3. `/talent` → profiles + ratings.
4. Click Post/Apply → full form works, saves to `localStorage`. No login block.
5. Hit Publish/Send → Clerk wall → create `profiles` → auto-submit draft.
Rule: guest never hits dead-end “login required” page.

## Student (logged-in)
```
POST (open) -> APPLY (applied, 1/gig, no self-apply)
 -> ACCEPT+FUND (in_progress + accepted, order created->funded)
 -> DELIVER (deliverable_url link)
 -> APPROVE+RELEASE (completed + released, fee cut) -> REVIEW
```

## Escrow timeline (pay on accept, 12%)
1. Poster picks bid `₹B` → Fund `₹B` → Razorpay order (paise) → pay.
2. Webhook → `funded`. Money held. Doer sees funded badge, starts work.
3. Doer submits link. Poster checks (hostel/class ok).
4. Approve → `released`: doer owed `B - round(B*0.12)`, platform keeps fee. Gig `completed`.
5. Either cancels before delivery → `refunded`, gig `open`.
6. Auto-release after 7 days (TODO cron v1.5). Disputes manual in v1 (WhatsApp + admin SQL).

## Edge cases
- Double-fund: blocked 409 by existing created/funded order per gig.
- Apply twice / own gig: blocked in API (TODO, add checks).
- Webhook retry: idempotent, returns existing if already funded.
- Payment fail: order stays `created → failed`, gig stays `open`.
- Small-amount: min ₹100 enforced in zod + SQL.
