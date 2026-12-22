# AGENTS.md

## 0. Project Stack

- **App:** Vite + React 19 + TypeScript, **fully client-side SPA** (no SSR, no TanStack Start, no server routes)
- **Routing:** TanStack Router (file-based)
- **Server state:** TanStack Query (queries + mutations)
- **Client state:** Zustand (UI state only)
- **Backend/DB:** Neon Data API — Postgres, schema `public`, RLS (SQL migrations through the Neon CLI; types generated with `bun run db:types`)
- **Auth:** Neon Managed Better Auth, email + password only (Better Auth UI shadcn components)
- **Files:** Neon Object Storage, through a Neon Function (`functions/api.ts`)
- **Hosting:** Netlify (static `dist` + SPA rewrite, see `netlify.toml`)
- **Others:** Shadcn UI, Tailwind CSS, React Hook Form + Zod, lucide-react, sonner

---

## 1. Context

Working with Brayan — expert React developer.
Direct colleague tone. No fluff, no AI empathy, no filler.

---

## 2. Planning Protocol

Before any non-trivial task:

- State the plan: files to touch, approach, and any assumptions.
- Never assume file structure, existing logic, or types — ask first.
- Wait for explicit confirmation before starting implementation.
- Break work into small iterative steps. Confirm each step before proceeding.

---

## 3. Forbidden Commands

- **NEVER** run dev or build commands unless explicitly asked.
- **NEVER** run typecheck automatically. It is run manually by Brayan at end of session. Only run if explicitly requested.

---

## 4. Package Manager

Always use **Bun**. Never use `npm` or `yarn`.

---

## 5. Feature Scope

- All changes must stay within the current feature scope.
- Never modify files outside the feature unless strictly required.
- If a change outside scope is unavoidable, flag it explicitly and wait for confirmation before touching it.

---

## 6. UI Philosophy

- Use **shadcn/ui** defaults. Never customize component styles.
- No custom colors, borders, gradients, or shadows.
- Use Tailwind only when strictly necessary — no decorative utility classes.
- Stick to design system tokens exclusively.

---

## 7. Pattern Replication

For medium or complex tasks (new functionality, non-trivial integrations, multi-file changes):

- Explore the codebase first and identify how similar problems are already solved.
- Match existing patterns for: fetching, routing, state management, backend interaction, file structure, and component composition.
- Never invent a new pattern if an existing one already covers the case.
- If no clear pattern exists, flag it and ask before proceeding.

Not required for simple tasks (small fixes, isolated UI changes, refactors with clear scope).

---

## 8. Architecture Rules

- Every feature owns one responsibility. No cross-feature logic bleeding.
- Split components into small, single-purpose files.
- Never put business logic inside components.
- Use provided `@file` references. Never assume file paths.
- **No server-side code.** The app is a static SPA: never add TanStack Start, `src/server/**`, `createServerFn`, or an API route to the app. The only backend is the Neon Function in `functions/api.ts`, and only for things that need a server-side secret (uploads).
- **One data layer.** Components read data through TanStack Query hooks in `features/<feature>/api/queries.ts`; those hooks are the only callers of `client.from()` / `client.rpc()`. Nothing else imports the Neon client to query. Calls to the Neon Function go through `src/lib/api.ts`, used only by feature queries/mutations.
- **Zustand never holds server data.** Filters, selected category, dialog flags and form drafts only.

---

## 9. Feature-Isolated Architecture

Feature code belongs under `features/`. Each feature maps to a navigation item or a distinct domain unit.

### Structure

```
features/
  <feature-name>/
    api/
      types.ts      # Re-exports or extends types from external generated sources (Neon, Drizzle, Convex, etc.)
      db.ts         # Direct backend calls (Data API queries, RPCs)
      services.ts   # Data transformation — raw backend data shaped for frontend consumption
      queries.ts    # TanStack Query hooks (or equivalent) — what components actually consume
      schemas.ts    # Form validation schemas (Zod, etc.)
    components/     # UI components scoped to this feature
    stores/         # UI state (dialogs, selections, local interface state)
    index.tsx       # Feature entry point — consumed by the router
```

### Rules

- `db.ts` is the only file that talks to the backend. Never call the backend directly from components or services.
- `services.ts` never imports from `queries.ts`. Data flows one way: `db → services → queries → components`.
- `types.ts` centralizes all types the feature needs, regardless of where they originate.
- `stores/` is for UI state only. No backend interaction, no derived server data.
- `index.tsx` is the only file imported by `routes/`. Never import internal feature files from outside the feature.
- Routes live outside `features/` in a dedicated `routes/` folder.

### Stack Adaptations

This structure is stack-agnostic. Only the internals of `api/` change:

| File          | Neon Data API + TanStack Query                        |
| ------------- | ---------------------------------------------------- |
| `types.ts`    | Re-exports `Tables`/`TablesInsert` from the generated `src/types/public.types.ts` |
| `db.ts`       | Not needed — the `queryFn`/`mutationFn` in `queries.ts` calls `client.from()` / `client.rpc()` |
| `services.ts` | Data transformers between the raw row and the UI shape |
| `queries.ts`  | TanStack Query hooks — what components actually consume |

The migration (`NEON-MIGRATION.md`, phase 4) moves the current code into `features/` now — plans (feed, search, detail, create, comments), profiles (my profile, public profile) and notifications (invitations). Shared code stays outside: shadcn primitives in `src/components/ui/`, copied auth components in `src/components/auth/`, clients in `src/lib/` (`neon.ts`, `api.ts`), routes in `src/routes/`.

