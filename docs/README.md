# KaarYA Docs Index

Intra-university, student-hires-student. Small gigs ₹100–₹5k. Web-only, independent backend.

| Doc | What |
|-----|------|
| [01-architecture](01-architecture.md) | System, stack, repo map, request flows, env, scaling rules |
| [02-database](02-database.md) | 5 tables, SQL, RLS, indexes, state machines |
| [03-api](03-api.md) | All Route Handlers: inputs, auth, outputs, errors |
| [04-workflows](04-workflows.md) | Guest vs student, escrow lifecycle, edge cases |
| [05-frontend](05-frontend.md) | Routes, components, theme, forms, localStorage drafts |
| [06-security](06-security.md) | Clerk, RLS, secrets, webhook verify, checklist |
| [07-website-mvp-architecture](07-website-mvp-architecture.md) | **Current contract:** website-first MVP — stack, schema, API target, student request flows, build phases B0–B5. Supersedes app-era assumptions in 01/04 where they conflict |

Source of truth: `supabase/schema.sql`, `lib/`, `app/api/orders/*`, `middleware.ts`.
