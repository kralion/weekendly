# Weekendly

Weekendly is a Spanish-language web app for **discovering, creating and joining weekend plans**. A user browses plans by category (music, art, sports, cinema, theatre, reading, leisure, events), searches by location/date/category, opens a plan, asks to join it (public plans join directly, private plans send a request), comments on it, reports it, and shares it. Plan owners manage participants and receive join requests as notifications. Each user has a public profile (bio, hobbies, languages, Instagram, phone) and a private "my profile" screen.

It is a **fully client-side single-page app**: one static bundle, no SSR, no server-side rendering, no app server. Everything it needs from a backend is Neon — the Data API for data, Managed Better Auth for accounts, Object Storage for images, and a single Neon Function for the three things that need a secret.

> Migration in progress. `NEON-MIGRATION.md` is the plan from the current Supabase + Clerk + TanStack Start code to the stack described here; until that lands, `src/` still contains the old code.

---

## Overview

| Item | Value |
| --- | --- |
| Domain | Social / plans and meetups (Peru — RENIEC DNI validation, WhatsApp coordination) |
| Language of the UI | Spanish |
| Type | Fully client-side SPA: Vite bundle, no SSR, no server routes |
| Package name | `weekendly` |
| Hosting | Vercel — static `dist` + SPA rewrite |

### Tech stack

| Layer | Choice | Where |
| --- | --- | --- |
| Build | Vite 8, static SPA | `vite.config.ts`, `index.html` |
| Framework | React 19 + TypeScript (strict) | `src/main.tsx` |
| Routing | TanStack Router, file-based | `src/routes/**`, `src/router.tsx`, `src/routeTree.gen.ts` |
| Server state | TanStack Query (queries + mutations) | `src/queries/**`, `src/lib/query-client.ts` |
| Client state | Zustand, UI state only | `src/stores/**` |
| UI kit | shadcn/ui + Radix primitives | `src/components/**`, `src/components/ui/**` |
| Styling | Tailwind CSS 4 (CSS-first, `@tailwindcss/vite`), CSS variables | `src/styles/global.css` |
| Icons / toasts | `lucide-react`, `sonner` | everywhere |
| Auth | Neon Managed Better Auth, email + password only | `src/lib/neon.ts`, `src/routes/_authed.tsx` |
| Database | Neon Postgres, schema `public`, via the Data API (PostgREST) + RLS | `src/queries/**` |
| Files | Neon Object Storage, `public_read` bucket | `functions/api.ts` |
| Backend | One Neon Function (Hono): upload, RENIEC, feedback | `functions/api.ts`, `neon.ts` |
| Types | Generated from Postgres, aliased | `src/types/public.types.ts`, `src/types/index.ts` |
| Forms | React Hook Form + Zod | auth and plan forms |
| Dates | `date-fns`, `react-datepicker` | `src/routes/_authed/search.tsx` |

---

## Functionalities by route

Route files mirror URLs exactly (`src/routes/_authed/plans/plan/$id.tsx` → `/plans/plan/:id`), and `src/routeTree.gen.ts` is generated from them. Everything except sign-in/sign-up sits under the pathless `_authed` layout, whose `beforeLoad` redirects to `/auth/sign-in` when `client.auth.getSession()` has no session.

| Route | File | What it does |
| --- | --- | --- |
| `/` | `src/routes/_authed/index.tsx` | Home feed. Greets the signed-in user, lists active plans (status `activo`, ordered by date) with the creator's profile embedded, and shows category chips (Música … Eventos) that filter the list. Header actions: search, notifications (bell filled when there are pending invitations), create plan, avatar. Empty state when nothing matches. |
| `/search` | `src/routes/_authed/search.tsx` | Search form: date + time picker (min = today), location input, toggleable category chips. Submitting stores the draft in the UI store and navigates to `/`; the feed query takes over from there (location `ilike`, category `overlaps`, date range `gte`/`lte`). |
| `/plans/plan/$id` | `src/routes/_authed/plans/plan/$id.tsx` | Plan detail: hero image, title, location, category chips, date/time, participant counter (`participants.length/max_participants`), description, organizer link. Actions: copy share link, report plan, join/leave, "Solicitar unirme" for private plans, participants dialog, add comment, comments list (10 newest). Warning banner when `reports > 10`. Join shows the confirmation modal with a WhatsApp deep link. Creator only: edit button. |
| `/plans/create` | `src/routes/_authed/plans/create.tsx` | **Placeholder.** Accepted `?id=` for editing. Hosts the create/edit form: RHF + Zod fields and an image via `uploadImage()` from the Function. |
| `/plans/profile/$id` | `src/routes/_authed/plans/profile/$id.tsx` | Public profile of another user: avatar, `@username`, bio. |
| `/notifications` | `src/routes/_authed/notifications.tsx` | Pending invitations for the signed-in user (`status = pending`, sender/receiver embedded). Accept calls the `accept_invitation` RPC (marks it accepted **and** adds the sender to the plan's participants, atomically); reject marks it rejected. Empty state when there are none. |
| `/my-profile` | `src/routes/_authed/my-profile/index.tsx` | **Partial.** Signed-in identity (avatar, name, `@username`) plus buttons for edit profile, my plans, matches. |
| `/auth/sign-in` | `src/routes/auth/sign-in.tsx` | Sign in form (`client.auth.signIn.email`), shadcn `Input`/`Button`, Spanish copy, link to sign-up, honours `?redirectTo=`. |
| `/auth/sign-up` | `src/routes/auth/sign-up.tsx` | Sign up form (`client.auth.signUp.email`), same look, link to sign-in. Creating the account also creates the `profiles` row (`ensureProfile`). |
| root | `src/routes/__root.tsx` | Layout: `Outlet` + sonner `Toaster`. No provider, no `HeadContent`/`Scripts` — the document shell is `index.html`. |

---

## Data model

`src/types/index.ts` holds **aliases only**; the row shapes come from `src/types/public.types.ts`, generated from Postgres with `gen-types`. Schema is `public`.

| Table | Key columns | Notes |
| --- | --- | --- |
| `profiles` | `user_id` (uuid PK → `neon_auth."user"`, cascade), `username` (unique), `bio`, `gender`, `phone`, `residency`, `languages[]`, `hobbies[]`, `ig_username`, `image_url`, `created_at` | `phone` powers the WhatsApp button. |
| `plans` | `id` (uuid), `creator_id` (uuid → profiles), `title`, `description`, `categories[]`, `location`, `date` (timestamptz), `image_url`, `max_participants`, `participants uuid[]`, `is_private`, `status` (`activo`/`cancelado`/`completado`), `reports`, `created_at`, `updated_at` | `participants` holds auth user ids; all writes go through RPCs, never a client-side array rewrite. |
| `comments` | `id` (bigint), `plan_id`, `user_id`, `message`, `created_at` | Fetched with the author's profile embedded, newest 10. |
| `invitations` | `id` (bigint), `plan_id`, `sender_id`, `receiver_id`, `message`, `status` (`pending`/`accepted`/`rejected`), `type` (`request`/`invite`), `created_at` | Join requests on private plans, and invites. |

RPCs (`db/0003_rpc.sql`) are the only way to change `participants`/`reports`: `join_plan`, `leave_plan`, `report_plan`, `accept_invitation` — all `security definer`, validating `auth.uid()` and plan capacity, so two simultaneous joins can't overflow `max_participants`.

RLS is the only authorization (the Data API has no permission layer): see `db/0002_rls.sql`. Nothing is granted to `anonymous`; the whole app is behind sign-in.

---

## Backend connection flow

```
route (component)
  → useQuery / useMutation            src/queries/**            ← the only data layer
  → client.from(...) / client.rpc(...) src/lib/neon.ts           ← JWT attached by the SDK
  → Neon Data API → Postgres (public) + RLS (auth.uid())
```

```
route (file upload, DNI lookup, feedback)
  → src/lib/api.ts                    ← reads session.token at call time
  → fetch(VITE_NEON_API_URL/…)        Authorization: Bearer <jwt>
  → Neon Function functions/api.ts    verifies the JWT (jose + NEON_AUTH_JWKS_URL)
  → Object Storage / apis.net.pe / Notion
```

The same data flow as the rest of the app: components never call `client` or `fetch` directly, only query/mutation hooks do. Third-party secrets exist only inside the Function; the browser bundle holds exactly two values, `VITE_NEON_URL` and `VITE_NEON_API_URL`.

---

## Environment variables

| Variable | Scope | Used by |
| --- | --- | --- |
| `VITE_NEON_URL` | browser | `src/lib/neon.ts` — the SDK derives the Managed Better Auth and Data API URLs from it |
| `VITE_NEON_API_URL` | browser | `src/lib/api.ts` — `invocation_url` of the `api` Function |
| `DATABASE_URL_UNPOOLED` | local only | `gen-types`; never `VITE_`, never committed |
| `API_RENIEC_TOKEN`, `NOTION_API_KEY`, `NOTION_DATABASE_ID` | Function | set at deploy time, read only inside `functions/api.ts` |

Auth and storage credentials for the Function (`AWS_*`, `NEON_AUTH_JWKS_URL`, `NEON_AUTH_BASE_URL`) are injected by `neon deploy` from `neon.ts` — not in `.env`.

---

## Scripts

```bash
bun install          # Bun is the package manager (bun.lock)
bun run dev          # vite
bun run build        # vite build → dist/
bun run preview      # vite preview
```

Database work is manual, not a script: run the four SQL files in order, refresh the Data API schema cache, then `gen-types`:

```bash
bunx @neondatabase/neon-js@latest gen-types \
  --db-url "$DATABASE_URL_UNPOOLED" --schema public \
  --output src/types/public.types.ts
```

Deploying the Function and its bucket: `neon link` once, then `neon deploy`.

---

## Known state

- Migration in progress: `src/` still imports `@supabase/supabase-js`, `@clerk/clerk-react`, `@tanstack/react-start` and Cloudinary; `src/server/**`, `src/start.tsx`, `schema.ts`, `db.ts`, `migrations/` and `src/database.types.ts` are removed by the plan in `NEON-MIGRATION.md`.
- `/auth/sign-in` and `/auth/sign-up` are static placeholders — no forms, no guard yet, so every route is reachable signed-out.
- `/plans/create` has no form; `/my-profile` buttons are no-ops; there is no profile edit screen.
- `ensureProfile()` (profile row after sign-up) does not exist yet, and `profiles.user_id` will be a FK, so nothing can be created before it does.
- Storage, RENIEC and feedback have no callers yet: they land with the forms that use them.
- No realtime: the UI relies on TanStack Query cache updates after each mutation.
- `docs/TANSTACK_START_MIGRATION_PLAN.md` records the Expo → web migration and is historical; `NEON-MIGRATION.md` is the active plan.

See `AGENTS.md` for agent rules and the feature-scoped pattern to follow, and `NEON-MIGRATION.md` for the phases.
