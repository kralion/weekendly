# Weekendly

Web app for discovering and creating weekend plans. A fully client-side single-page app (Vite + TanStack Router), backed by Neon: Data API, Managed Better Auth and Object Storage.

## Tech Stack

- **Build:** Vite (static SPA, no SSR)
- **Routing:** TanStack Router (file-based)
- **Server state:** TanStack Query
- **UI state:** Zustand
- **Styling:** Tailwind CSS + shadcn/ui
- **Auth:** Neon Managed Better Auth (email + password)
- **Database:** Neon Postgres, Data API, schema `public`, RLS
- **Files:** Neon Object Storage, through a Neon Function (`functions/api.ts`)
- **Forms:** React Hook Form + Zod
- **Hosting:** Netlify (static `dist` + SPA rewrite)

## Getting Started

1. Install dependencies:
   ```bash
   bun install
   ```

2. Copy `.env.example` to `.env` and fill in your keys:
   ```bash
   cp .env.example .env
   ```

3. Run the dev server:
   ```bash
   bun run dev
   ```

4. Build for production:
   ```bash
   bun run build
   ```

5. Preview the production build:
   ```bash
   bun run preview
   ```

## Neon Setup

1. Create the Neon project (Postgres ≤ 18, a region that supports Functions and Object Storage), enable **Better Auth** and the **Data API** with `auth_provider = neon_auth`, exposed schema `public`.
2. Apply SQL migrations through the Neon CLI:
   ```bash
   neon migrations apply
   ```
3. Refresh the Data API schema cache (Console → Data API → Refresh schema cache).
4. Regenerate the row types:
   ```bash
   bun run db:types
   ```
5. Deploy the Function and its bucket (needs the Neon CLI, once):
   ```bash
   neon link
   neon deploy
   ```
   `neon functions get api` prints the invocation URL → `VITE_NEON_FUNCTION_URL` (needed on Netlify for image uploads).

`src/types/public.types.ts` is generated — never edit it by hand. Regenerate it after any schema change.

## Project Structure

```
features/               # plans, profiles, notifications (feature-scoped code)
functions/api.ts        # the only backend: upload
neon.ts                 # declares the `api` function and the bucket
src/
├── components/         # React components (ui/ = shadcn primitives)
├── lib/                # neon client, api calls, session, utils
├── queries/            # TanStack Query queries + mutations
├── routes/             # TanStack Router file-based routes
├── stores/             # Zustand UI state only
├── styles/             # Global CSS
├── types/              # generated public.types.ts + aliases
├── router.tsx          # Router config
├── routeTree.gen.ts    # Auto-generated route tree
└── main.tsx            # SPA entry (QueryClient + RouterProvider)
```

## Environment Variables

| Variable | Where | Used by |
| --- | --- | --- |
| `VITE_NEON_AUTH_URL` | browser (Netlify) | Neon Managed Better Auth |
| `VITE_NEON_DATA_API_URL` | browser (Netlify) | Neon Data API |
| `DATABASE_URL` | local only | `db:types` + Neon CLI |

Storage credentials are injected into the Neon Function by `neon deploy`, never exposed on Netlify. See `.env.example`.

## Docs

- `PROJECT.md` — what the app is, route by route, data model, env.
- `NEON-MIGRATION.md` — the migration plan from Supabase + Clerk to this stack.
- `AGENTS.md` — agent guidelines, stack, patterns.
