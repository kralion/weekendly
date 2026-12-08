# Weekendly

Weekendly is a Spanish-language web app for **discovering, creating and joining weekend plans**. A user browses plans by category (music, art, sports, cinema, theatre, reading, leisure, events), searches by location/date/category, opens a plan, asks to join it (public plans join directly, private plans send a request), comments on it, reports it, and shares it. Plan owners manage participants and receive join requests as notifications. Each user has a public profile (bio, hobbies, languages, Instagram, phone) and a private "my profile" screen.

Currently a web-only rewrite of an Expo/React Native app, mid-migration to TanStack Start. Some screens are still placeholders (see [Known state](#known-state)).

---

## Overview

| Item | Value |
| --- | --- |
| Domain | Social / plans and meetups (Peru — RENIEC DNI validation, WhatsApp coordination) |
| Language of UI | Spanish |
| Type | Full-stack web app (SSR-capable), SPA-style client data fetching |
| Package name | `weekendly` |
| Hosting | Vercel (`vercel.json`), output `dist/client` |

### Tech stack

| Layer | Choice | Where |
| --- | --- | --- |
| Framework | TanStack Start (Vite 7 + React 18) | `vite.config.ts`, `src/start.tsx` |
| Routing | TanStack Router, file-based | `src/routes/**`, `src/router.tsx` |
| UI kit | shadcn/ui + Radix primitives | `src/components/ui/**` |
| Styling | Tailwind CSS 3, CSS variables (`global.css`) | `src/styles/global.css`, `tailwind.config.js` |
| Icons | `lucide-react` | everywhere |
| Auth | Clerk (`@clerk/clerk-react`) | `src/routes/__root.tsx` |
| Database | Supabase Postgres, schema **`weekendly`**, accessed through PostgREST | `src/lib/supabase.ts`, `src/database.types.ts` |
| Client state | Zustand (one store per domain) | `src/stores/**` |
| Forms / validation | React Hook Form + Zod (declared; forms not built yet) | `package.json` |
| Toasts | `sonner` | `__root.tsx` (`<Toaster />`) |
| Dates | `date-fns`, `react-datepicker` | `src/routes/search.tsx` |
| Server functions | TanStack Start `createServerFn` | `src/server/**` |
| Legacy / unused | Neon + Drizzle (`schema.ts`, `db.ts`, `drizzle.config.ts`, `migrations/`) | repo root — not imported by `src/` |

---

## Functionalities by route

Route files mirror URLs exactly (`src/routes/plans/plan/$id.tsx` → `/plans/plan/:id`), and `src/routeTree.gen.ts` is generated from them.

| Route | File | What it does |
| --- | --- | --- |
| `/` | `src/routes/index.tsx` | Home feed. Greets the Clerk user, loads active plans (`fetchPlans`, status `activo`, ordered by date) plus their own profile, shows horizontal category chips (Música … Eventos) that filter the list, and renders each plan as a `PlanCard`. If a search is active it shows the search results instead of the filter. Header actions: search (`/search`), notifications (bell, filled when there are pending invitations), create plan (`/plans/create`), avatar (`/my-profile`). Empty state when nothing matches. |
| `/search` | `src/routes/search.tsx` | Search form: date+time picker (min = today), location text input, toggleable category chips. On submit it calls the `search` store action (location `ilike`, exact `date`, `categories` array `overlaps`) and navigates back to `/` to display results. |
| `/plans/plan/$id` | `src/routes/plans/plan/$id.tsx` | Plan detail: hero image, title, location, category chips, date/time, participant counter (`participants.length/max_participants`), description, organizer link (`/plans/profile/$id`). Actions: copy share link, report plan, join / leave, "Solicitar unirme" for private plans (invitation dialog), participants dialog, add comment, comments list (10 newest, with avatar + date). Shows a warning banner when `reports > 10`. Join shows the confirmation modal with a WhatsApp deep link to the organizer. Owner only: edit button → `/plans/create?id=…`. |
| `/plans/create` | `src/routes/plans/create.tsx` | **Placeholder.** Renders a "por implementar" note; intended to host the create/edit plan form (accepts `?id=` for editing). |
| `/plans/profile/$id` | `src/routes/plans/profile/$id.tsx` | Public profile of another user (read via `fetchSpecificProfileById`): avatar, `@username`, bio. |
| `/notifications` | `src/routes/notifications.tsx` | Pending invitations for the signed-in user (`status = pending`, sender/receiver profiles joined). Each item can be accepted (adds the sender to the plan's participants and marks the invitation accepted) or rejected. Empty state when there are none. |
| `/my-profile` | `src/routes/my-profile/index.tsx` | **Partial.** Shows Clerk identity (avatar, name, `@username`) and three buttons (Editar perfil, Mis planes, Matches) that currently navigate back to the same route. |
| `/auth/sign-in` | `src/routes/auth/sign-in.tsx` | **Placeholder.** Static welcome screen with a link to sign-up; no Clerk form yet. |
| `/auth/sign-up` | `src/routes/auth/sign-up.tsx` | **Placeholder.** Static sign-up screen with a link to sign-in. |
| root layout | `src/routes/__root.tsx` | HTML document (`lang="es"`), `ClerkProvider` + `ClerkLoaded`, `Outlet`, sonner `Toaster`, global CSS. Throws at startup if `VITE_CLERK_PUBLISHABLE_KEY` is missing. |

---

## Data model

Defined twice for now: `src/types/index.ts` (app-facing) and `src/database.types.ts` (Supabase generated, schema `weekendly`). Postgres tables also mirrored in `schema.ts` (Drizzle, unused).

| Table | Key columns | Notes |
| --- | --- | --- |
| `profiles` | `user_id` (PK, Clerk user id, **not** a Supabase FK), `username`, `bio`, `gender`, `phone`, `residency`, `languages[]`, `hobbies[]`, `ig_username`, `image_url`, `created_at` | Created on onboarding; `phone` powers the WhatsApp button. |
| `plans` | `id` (uuid), `creator_id`, `title`, `description`, `categories[]`, `location`, `date` (text, ISO string), `image_url`, `max_participants`, `participants[]`, `is_private`, `status` (`activo`/`cancelado`/`completado`), `reports`, `created_at`, `updated_at` | `participants` is an array of Clerk user ids; joins/leaves are array rewrites. |
| `comments` | `id` (serial), `plan_id`, `user_id`, `message`, `created_at` | Fetched nested with `profiles` via PostgREST embedding. |
| `invitations` | `id` (serial), `plan_id`, `sender_id`, `receiver_id`, `message`, `status` (`pending`/`accepted`/`rejected`), `type` (`request`/`invite`), `created_at` | Used both for join requests (private plans) and for invites. |

Featured Supabase reads use PostgREST relationship aliases, e.g. `select("*, profiles:creator_id(*)")` for plans and `sender:profiles!invitations_sender_id_fkey(*)` for invitations.

---

## Environment variables

Copy `.env.example` to `.env`:

| Variable | Scope | Used by |
| --- | --- | --- |
| `VITE_CLERK_PUBLISHABLE_KEY` | client | `__root.tsx` (required — app throws without it) |
| `CLERK_SECRET_KEY` | server | `src/server/profile.ts` (Clerk Backend API) |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | client | `src/lib/supabase.ts` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_UPLOAD_PRESET` | server | `src/server/cloudinary.ts` (unsigned preset upload) |
| `API_RENIEC_TOKEN` | server | `src/server/reniec.ts` (apis.net.pe DNI lookup) |
| `NOTION_API_KEY`, `NOTION_DATABASE_ID` | server | `src/server/feedback.ts` (feedback as Notion pages) |
| `DATABASE_URL` | server | `db.ts` / `drizzle-kit` (Neon, currently unused) |

`VITE_`-prefixed variables are inlined into the client bundle; everything else is server-only. The Supabase **anon** key is public by design and protected by Row-Level Security in the `weekendly` schema.

---

## Scripts

```bash
bun install       # package manager is Bun (lockfile: bun.lock)
bun run dev       # vite dev
bun run build     # vite build
bun start         # node dist/server/server.js
```

`README.md` and `vercel.json` still say `npm`; Bun is the project standard (`AGENTS.md`). Drizzle (unused): `bunx drizzle-kit generate` / `migrate` against `schema.ts` → `migrations/`.

---

## Known state

- Auth screens (`/auth/sign-in`, `/auth/sign-up`) are static placeholders; no Clerk `<SignIn />` and no route guards, so every route is publicly reachable.
- `/plans/create` has no form; `createPlan`/`updatePlan` store actions exist but are unreferenced from the UI.
- `/my-profile` buttons are no-ops; there is no profile edit screen.
- The four server functions in `src/server/**` (`uploadToCloudinary`, `sendFeedback`, `fetchProfileById`, `validateDni`) are implemented but not yet called from any route or component.
- `createClerkSupabaseClient()` (Clerk JWT template `supabase`) is defined in `src/lib/supabase.ts` but unused: stores use the module-level `supabase` client (anon key, no `Authorization` header), so Supabase requests currently reach RLS as `anon`.
- Neon/Drizzle (`schema.ts`, `db.ts`, `migrations/`) coexist with Supabase but nothing in `src/` imports them.
- Plan/participant/comment updates do not use realtime subscriptions — the UI relies on optimistic Zustand updates after awaited writes.
- `docs/TANSTACK_START_MIGRATION_PLAN.md` records the Expo → TanStack Start migration and the remaining screens.

See `AGENTS.md` for agent rules, architecture patterns and the full frontend ↔ backend connection flow.
