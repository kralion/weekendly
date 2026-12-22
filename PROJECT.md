# Weekendly

Weekendly is a Spanish-language web app for **discovering, creating and joining weekend plans**. A user browses plans by category (music, art, sports, cinema, theatre, reading, leisure, events), searches by location/date/category, opens a plan, asks to join it (public plans join directly, private plans send a request), comments on it, reports it, and shares it. Plan owners manage participants and receive join requests as notifications. Each user has a public profile (bio, hobbies, languages, Instagram, phone) and a private "my profile" screen.

It is a **fully client-side single-page app**: one static bundle, no SSR, no server-side rendering, no app server. Everything it needs from a backend is Neon — the Data API for data, Managed Better Auth for accounts, Object Storage for images, and a single Neon Function for the things that need a secret.

---

## Overview

| Item | Value |
| --- | --- |
| Domain | Social / plans and meetups (Peru — WhatsApp coordination) |
| Language of the UI | Spanish |
| Type | Fully client-side SPA: Vite bundle, no SSR, no server routes |
| Package name | `weekendly` |
| Hosting | Netlify — static `dist` + SPA rewrite (`netlify.toml`) |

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
| Backend | One Neon Function (Hono): image upload | `functions/api.ts`, `neon.ts` |
| Types | Generated from Postgres, aliased | `src/types/public.types.ts`, `src/types/index.ts` |
| Forms | React Hook Form + Zod | auth and plan forms |
| Dates | `date-fns`, `react-datepicker` | `src/routes/_authed/search.tsx` |

---

## Functionalities by route

Route files mirror URLs exactly (`src/routes/_authed/plans/plan/$id.tsx` → `/plans/plan/:id`), and `src/routeTree.gen.ts` is generated from them. Everything except `/auth/*` sits under the pathless `_authed` layout, which redirects to `/auth/sign-in` when the session is absent and bootstraps the `profiles` row.

| Route | File | What it does |
| --- | --- | --- |
| `/` | `src/routes/_authed/index.tsx` | Home feed. Greets the signed-in user, lists active plans (status `activo`, ordered by date) with the creator's profile embedded, and shows category chips (Música … Eventos) that filter the list. Header actions: search, notifications (bell filled when there are pending invitations), create plan, avatar. Empty state when nothing matches. |
| `/search` | `src/routes/_authed/search.tsx` | Search form: date + time picker (min = today), location input, toggleable category chips. Submitting stores the draft in the UI store and navigates to `/`; the feed query takes over from there (location `ilike`, category `overlaps`, date range `gte`/`lte`). |
| `/plans/plan/$id` | `src/routes/_authed/plans/plan/$id.tsx` | Plan detail: hero image, title, location, category chips, date/time, participant counter (`participants.length/max_participants`), description, organizer link. Actions: copy share link, report plan, join/leave, "Solicitar unirme" for private plans, participants dialog, add comment, comments list (10 newest). Warning banner when `reports > 10`. Join shows the confirmation modal with a WhatsApp deep link. Creator only: edit button. |
| `/plans/create` | `src/routes/_authed/plans/create.tsx` | Create/edit plan form: RHF + Zod (title, description, location, date/time, max participants, categories, private flag) and image upload via `uploadImage()` (Neon Function → Object Storage). `?id=` switches to edit mode.
| `/plans/profile/$id` | `src/routes/_authed/plans/profile/$id.tsx` | Public profile of another user: avatar, `@username`, bio. |
| `/notifications` | `src/routes/_authed/notifications.tsx` | Pending invitations for the signed-in user (`status = pending`, sender/receiver embedded). Accept calls the `accept_invitation` RPC (marks it accepted **and** adds the sender to the plan's participants, atomically); reject marks it rejected. Empty state when there are none. |
| `/my-profile` | `src/routes/_authed/my-profile/index.tsx` | Profile editor: avatar, full name, username, bio, phone, residency, Instagram and profile image upload via `uploadImage()` (Neon Function → Object Storage), plus sign out. |
| `/auth/$path` | `src/routes/auth/$path.tsx` | Sign in / sign up form (nombre, apellido, email, password; `useSignInEmail` / `useSignUpEmail` from Better Auth UI), shadcn `Input`/`Button`, Spanish copy, link between them, honours `?redirectTo=`. Creating the account also creates the `profiles` row (`useEnsureProfile` in the `_authed` layout). |
| root | `src/routes/__root.tsx` | Layout: `AuthProvider` + `Outlet` + sonner `Toaster`. No `HeadContent`/`Scripts` — the document shell is `index.html`. |

---

## Data model

`src/types/index.ts` holds **aliases only**; the row shapes come from `src/types/public.types.ts`, generated from Postgres with `gen-types`. Schema is `public`.

| Table | Key columns | Notes |
| --- | --- | --- |
| `profiles` | `user_id` (uuid PK → `neon_auth."user"`, cascade), `username` (unique), `bio`, `gender`, `phone`, `residency`, `languages[]`, `hobbies[]`, `ig_username`, `image_url`, `created_at` | `phone` powers the WhatsApp button. |
| `plans` | `id` (uuid), `creator_id` (uuid → profiles), `title`, `description`, `categories[]`, `location`, `date` (timestamptz), `image_url`, `max_participants`, `participants uuid[]`, `is_private`, `status` (`activo`/`cancelado`/`completado`), `reports`, `created_at`, `updated_at` | `participants` holds auth user ids; all writes go through RPCs, never a client-side array rewrite. |
| `comments` | `id` (bigint), `plan_id`, `user_id`, `message`, `created_at` | Fetched with the author's profile embedded, newest 10. |
| `invitations` | `id` (bigint), `plan_id`, `sender_id`, `receiver_id`, `message`, `status` (`pending`/`accepted`/`rejected`), `type` (`request`/`invite`), `created_at` | Join requests on private plans, and invites. |

RPCs are the only way to change `participants`/`reports`: `join_plan`, `leave_plan`, `report_plan`, `accept_invitation` — all `security definer`, validating `auth.uid()` and plan capacity, so two simultaneous joins can't overflow `max_participants`.

RLS is the only authorization (the Data API has no permission layer). Nothing is granted to `anonymous`; the whole app is behind sign-in.

---

## Backend connection flow

```
route (component)
  → useQuery / useMutation            src/queries/**            ← the only data layer
  → client.from(...) / client.rpc(...) src/lib/neon.ts           ← JWT attached by the SDK
  → Neon Data API → Postgres (public) + RLS (auth.uid())
```

```
route (file upload)
  → src/lib/api.ts                    ← reads session.token at call time
  → fetch(VITE_NEON_FUNCTION_URL/…)        Authorization: Bearer <jwt>
  → Neon Function functions/api.ts    verifies the JWT (jose + NEON_AUTH_JWKS_URL)
  → Object Storage
```

The same data flow as the rest of the app: components never call `client` or `fetch` directly, only query/mutation hooks do. Third-party secrets exist only inside the Function; the browser bundle uses `VITE_NEON_AUTH_URL` and `VITE_NEON_DATA_API_URL`.

---

## Environment variables

| Variable | Scope | Used by |
| --- | --- | --- |
| `VITE_NEON_AUTH_URL` | browser (Netlify) | `src/lib/neon.ts` — Neon Managed Better Auth URL |
| `VITE_NEON_DATA_API_URL` | browser (Netlify) | `src/lib/neon.ts` — Neon Data API URL |
| `VITE_NEON_FUNCTION_URL` | browser (Netlify) | `src/lib/api.ts` — `api` Neon Function invocation URL (image uploads) |
| `DATABASE_URL` | local only | `bun run db:types` and the Neon CLI; never `VITE_`, never committed |

Auth and storage credentials for the Function (`AWS_*`, `NEON_AUTH_JWKS_URL`, `NEON_AUTH_BASE_URL`) are injected by `neon deploy` from `neon.ts` — not in `.env`.

---

## Scripts

```bash
bun install          # Bun is the package manager (bun.lock)
bun run dev          # vite
bun run build        # vite build → dist/
bun run preview      # vite preview
```

Database work is manual: apply migrations with the Neon CLI, refresh the Data API schema cache, then regenerate types:

```bash
neon migrations apply
bun run db:types
```

Deploying the Function and its bucket: `neon link` once, then `neon deploy`.

---

## Known state

- Uploads go through the `api` Neon Function into the `weekendly-public` bucket; the browser needs `VITE_NEON_FUNCTION_URL` (set locally; add it on Netlify for uploads to work there).
- No realtime: the UI relies on TanStack Query cache updates after each mutation.
- `docs/TANSTACK_START_MIGRATION_PLAN.md` records the Expo → web migration and is historical; `NEON-MIGRATION.md` records the Supabase → Neon migration plan.

See `AGENTS.md` for agent rules and the feature-scoped pattern to follow.
