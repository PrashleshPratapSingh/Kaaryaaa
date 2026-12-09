# 05 — Frontend

## Routes (current → target)
| Current | State | Target v1 |
|---------|-------|-----------|
| `app/page.tsx` | done, landing | keep, add campus badge |
| `app/browse/page.tsx` | placeholder 3 cards | merge into `/talent` |
| `app/org/page.tsx` | demo gigs, no DB | → `/dashboard/posted` with real query + `EscrowActions` |
| `app/org/post-gig/page.tsx` | client form, `alert()` only | → `/post-gig`, POST to `/api/gigs`, localStorage draft |
| — | missing | `/gigs`, `/gigs/[id]`, `/gigs/[id]/apply`, `/dashboard/applied`, `/talent` |

## Components
- `Header.tsx` — white bar, K logo, Orgs pill (rename to Campus), Browse/Dashboard/+Post gig.
- `Button.tsx` — `black|white|yellow` variants, `brutal-btn`.
- `EscrowActions.tsx` — client-only fund/release/refund, props `{gigId, applicationId?, orderId?, orderStatus?}`.

## Theme (do not change)
`lib/theme.ts`: `#FFE500/#000/#FFF/#F5F3E8/#171811`, borders 2/3/4, radius 8/16/24, `hard 4px` shadow.
`app/globals.css`: `.brutal-card/.brutal-btn/.brutal-input`. No new colors.

## Forms pattern (for new pages)
```tsx
"use client";
const [draft, setDraft] = useState(() => JSON.parse(localStorage.getItem("post-gig") ?? "{}"));
useEffect(() => localStorage.setItem("post-gig", JSON.stringify(draft)), [draft]);
// on submit: if (!isSignedIn) openSignUp + keep draft; else fetch("/api/gigs", {method:"POST", body: JSON.stringify(zodParsed)})
```
Validate with `lib/validators.ts` before fetch.

## Data fetching
- Public lists: Server Component + `createClient()` (anon), `select` with `.range()`, `revalidate = 60`.
- Dashboard: Server Component + `auth()` → service-role filtered by `clerk_id`, or client fetch to API.
