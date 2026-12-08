# Weekendly — Migration Plan: Supabase + Clerk → Neon

Migration of the Weekendly backend from **Supabase (DB) + Clerk (auth) + Cloudinary (images)** to a **Neon-only backend**:

| Concern | Today | Target |
| --- | --- | --- |
| Database access | `@supabase/supabase-js` (PostgREST on schema `weekendly`) | **Neon Data API** via `@neon/neon-js` (PostgREST-compatible, schema `public`) |
| Auth | Clerk (`@clerk/clerk-react`) | **Managed Better Auth** (Neon), **email + password only** |
| Images | Cloudinary unsigned preset via a TanStack server function | **Neon Object Storage**, reached through a **Neon Function** |
| Types | Hand-written `src/types/index.ts` + Supabase-generated `src/database.types.ts` | **Generated** `src/types/public.types.ts` (sync script), aliased in `src/types/index.ts` |
| ORM / migrations | Drizzle (`schema.ts`, `db.ts`, `drizzle.config.ts`, `migrations/`) | **No Drizzle.** Plain SQL migration files + `psql` script |
| Hosting | Vercel (`dist/client`) | Unchanged (TanStack Start on Vercel; Neon Functions host only the upload endpoint) |

Constraints carried from `AGENTS.md`: Bun only, shadcn defaults, TanStack Start/Router, Zustand stores, no dev/build runs unless asked.

> This is a plan, not a record of work done. Nothing in `src/` has been changed yet.

### No data migration, fresh database

**This migration moves code, not data.** The Neon project starts empty:

- No `pg_dump`, no CSV export, no import script, no row-by-row copy. The Supabase project is left as-is and eventually discarded.
- Every table is created from zero by the SQL migrations in §3 and filled with fresh data: new accounts, new profiles, new plans, new comments, new invitations.
- Accounts are necessarily new: Managed Better Auth cannot import Supabase password hashes, so every user signs up again (email + password).
- Image URLs uploaded to Cloudinary are not carried over either; images are re-uploaded to Object Storage when a plan or profile is created.
- Consequence: existing Supabase users and content are lost on cutover. That is accepted and is the chosen trade-off — plan for a pre-launch cutover, not a live one.

---

## 1. Target architecture

```
Browser (TanStack Start SPA)
│
├── client.auth.*        ──► Managed Better Auth  (ep-xxx.neonauth.<region>.neon.tech/neondb/auth)
│   signUp.email / signIn.email / getSession / signOut
│   session.token = short-lived JWT (≈15 min, EdDSA)
│
├── client.from(...)     ──► Neon Data API  (ep-xxx.apirest.<region>.neon.tech/neondb/rest/v1)
│   select/insert/update/delete/rpc, JWT attached automatically by the SDK
│   → Postgres + GRANTs + RLS (auth.uid())
│
└── fetch(fnUrl/upload)  ──► Neon Function `upload` (functions/upload.ts, Hono)
    Authorization: Bearer <session.token>
    → verify JWT against NEON_AUTH_JWKS_URL (jose)
    → PutObject to Object Storage bucket `weekendly-public` (AWS_* injected by Neon)
    → returns the object URL
```

Everything runs on one Neon project, one branch, database `neondb`, schema **`public`** (the Data API default). The database is created fresh — no rows are carried over from Supabase. Functions and Object Storage require a project in `aws-us-east-2`, `aws-us-east-1`, `aws-eu-central-1` or `aws-ap-southeast-1`; the Data API requires Postgres ≤ 18. **Create the project with that in mind.**

Two things stay as they are: `src/server/reniec.ts` and `src/server/feedback.ts` (DNI lookup, Notion feedback) — they hold server-only secrets and keep running as TanStack server functions on Vercel. `src/server/profile.ts` and `src/server/cloudinary.ts` are deleted (Clerk Backend API and Cloudinary both disappear).

---

## 2. Phase 0 — Prep

- [ ] Branch `feat/neon-migration`; freeze feature work on `main`.
- [ ] `bun install -g neon@latest` and `neon auth login`.
- [ ] Create the Neon project in a supported region, Postgres 18 (or earlier), database `neondb`.
- [ ] **No data import.** Do not export or load the Supabase rows: the Neon database starts empty and is filled by hand (or by `db/seed.sql`) after the migrations run.
- [ ] Schema: **`public`**, decided. The Data API's `add_default_grants` and `gen-types` both default to it, so there is no second schema to expose, grant, or pass with `--schema`.
- [ ] `neon link` in the repo root (writes `.neon`, pulls `DATABASE_URL`, `DATABASE_URL_UNPOOLED` into `.env`).

**Exit criteria:** `psql "$DATABASE_URL_UNPOOLED" -c 'select version()'` works locally.

---

## 3. Phase 1 — Database: schema, RLS, RPCs (no Drizzle)

New layout, replacing Drizzle:

```
db/
  migrations/
    0001_init.sql          # enums, tables, indexes
    0002_rls.sql           # enable RLS, policies, grants
    0003_functions.sql     # join_plan / leave_plan / report_plan / accept_invitation
  seed.sql                 # optional demo rows
scripts/
  migrate.ts               # applies db/migrations/*.sql in order via psql
```

`scripts/migrate.ts` shells out to `psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f <file>`, skipping files already recorded in a small `public._migrations` table (filename + applied_at). No ORM, no codegen.

### 3.1 Schema changes vs. today

| Change | Why |
| --- | --- |
| All user-id columns become `uuid` referencing `neon_auth."user"(id)` | Better Auth ids are UUIDs; `auth.uid()` (uuid) then works directly in RLS instead of casting text |
| `plans.date` `text` → `timestamptz` | Today search does an exact string match on an ISO timestamp; a real timestamp allows day/range filtering |
| `participants uuid[] NOT NULL DEFAULT '{}'`, `categories text[] NOT NULL DEFAULT '{}'`, `reports int NOT NULL DEFAULT 0`, `status` default `'activo'` | Remove null handling scattered through the stores |
| `profiles.user_id` becomes a real FK with `ON DELETE CASCADE` | Deleting the auth user cleans up the profile |
| Indexes: `plans(status, date)`, `plans USING gin(categories)`, `comments(plan_id, created_at desc)`, `invitations(receiver_id, status)` | The four hot queries (feed, search, comments, notifications) |
| No `weekendly` schema | Data API default |

```sql
-- db/migrations/0001_init.sql (excerpt)
create type public.gender as enum ('Hombre', 'Mujer', 'Otro');
create type public.plan_status as enum ('activo', 'cancelado', 'completado');
create type public.invitation_status as enum ('pending', 'accepted', 'rejected');
create type public.invitation_type as enum ('request', 'invite');

create table public.profiles (
  user_id     uuid primary key references neon_auth."user"(id) on delete cascade,
  username    text not null unique,
  bio         text,
  gender      public.gender,
  phone       text,
  residency   text,
  languages   text[] not null default '{}',
  hobbies     text[] not null default '{}',
  ig_username text,
  image_url   text,
  created_at  timestamptz not null default now()
);

create table public.plans (
  id               uuid primary key default gen_random_uuid(),
  creator_id       uuid not null references public.profiles(user_id) on delete cascade,
  title            text not null,
  description      text,
  categories       text[] not null default '{}',
  location         text,
  date             timestamptz,
  image_url        text,
  max_participants int not null default 2,
  participants     uuid[] not null default '{}',
  is_private       boolean not null default false,
  status           public.plan_status not null default 'activo',
  reports          int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz
);

create table public.comments (
  id         bigint generated by default as identity primary key,
  plan_id    uuid not null references public.plans(id) on delete cascade,
  user_id    uuid not null references public.profiles(user_id) on delete cascade,
  message    text not null,
  created_at timestamptz not null default now()
);

create table public.invitations (
  id          bigint generated by default as identity primary key,
  plan_id     uuid not null references public.plans(id) on delete cascade,
  sender_id   uuid not null references public.profiles(user_id) on delete cascade,
  receiver_id uuid not null references public.profiles(user_id) on delete cascade,
  message     text,
  status      public.invitation_status not null default 'pending',
  type        public.invitation_type not null default 'request',
  created_at  timestamptz not null default now()
);
```

### 3.2 RLS — mandatory, the Data API has no permission layer

Every table: `alter table … enable row level security;` plus policies for `authenticated`, and **no** grants to `anonymous` except `select` on `plans`/`profiles` if the feed should work signed-out (decision: keep the whole app behind sign-in, so `anonymous` gets nothing).

```sql
-- db/migrations/0002_rls.sql (excerpt)
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

alter table public.profiles enable row level security;
create policy profiles_read   on public.profiles for select to authenticated using (true);
create policy profiles_own    on public.profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy profiles_insert on public.profiles for insert to authenticated with check (auth.uid() = user_id);

alter table public.plans enable row level security;
create policy plans_read on public.plans for select to authenticated
  using (status = 'activo' or creator_id = auth.uid() or auth.uid() = any (participants));
create policy plans_insert on public.plans for insert to authenticated with check (creator_id = auth.uid());
create policy plans_update_own on public.plans for update to authenticated
  using (creator_id = auth.uid()) with check (creator_id = auth.uid());
-- participants/reports writes are NOT granted directly; they go through the RPCs below

alter table public.comments enable row level security;
create policy comments_read   on public.comments for select to authenticated using (true);
create policy comments_insert on public.comments for insert to authenticated with check (user_id = auth.uid());

alter table public.invitations enable row level security;
create policy invitations_read   on public.invitations for select to authenticated
  using (receiver_id = auth.uid() or sender_id = auth.uid());
create policy invitations_insert on public.invitations for insert to authenticated with check (sender_id = auth.uid());
create policy invitations_update on public.invitations for update to authenticated
  using (receiver_id = auth.uid() or sender_id = auth.uid());
```

`plans_update_own` restricts direct updates to the creator, so `join_plan`/`leave_plan`/`report_plan` must be `security definer` with a pinned `search_path` (or granted `update` on the `participants`/`reports` columns only to a helper role). Simplest correct choice: **`security definer`** functions owned by the schema owner, each validating `auth.uid()` itself.

### 3.3 RPCs (replace the read-modify-write array updates)

The stores currently rewrite `participants` and `reports` from client state — racy and unfixable under RLS. Move them into Postgres and call them with `client.rpc()`:

| RPC | Replaces | Signature |
| --- | --- | --- |
| `join_plan(p_plan_id uuid)` | `usePlans.joinPlan` | returns the updated `plans` row; raises `plan_full`, `plan_not_active`, `plan_not_found` |
| `leave_plan(p_plan_id uuid)` | `usePlans.leavePlan` | returns the row |
| `report_plan(p_plan_id uuid)` | `usePlans.reportPlan` | returns the new `reports` count |
| `accept_invitation(p_invitation_id bigint)` | `useInvitations.acceptInvitation` | marks the invitation accepted **and** adds `sender_id` to `participants`, atomically |

```sql
create or replace function public.join_plan(p_plan_id uuid)
returns public.plans
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_plan public.plans; v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthenticated'; end if;
  select * into v_plan from public.plans where id = p_plan_id for update;
  if not found then raise exception 'plan_not_found'; end if;
  if v_plan.status <> 'activo' then raise exception 'plan_not_active'; end if;
  if v_uid = v_plan.creator_id then return v_plan; end if;
  if v_uid = any (v_plan.participants) then return v_plan; end if;
  if coalesce(array_length(v_plan.participants, 1), 0) >= v_plan.max_participants then
    raise exception 'plan_full';
  end if;
  update public.plans
     set participants = participants || v_uid, updated_at = now()
   where id = p_plan_id
  returning * into v_plan;
  return v_plan;
end $$;
```

### 3.4 Profile bootstrap

`profiles.user_id` is an FK, so a row must exist before anything is created. Two options, pick one in phase 1:

- **A (recommended):** app-side `ensureProfile()` — after sign-up (and on first `getSession` if no profile row), insert `{ user_id, username }` from `client.auth.getSession()` data. No dependency on the managed `neon_auth` schema.
- **B:** a DB trigger on `neon_auth."user"` `after insert`. Fewer round-trips, but couples us to a managed schema's internals.

**Exit criteria:** all four tables exist **empty** in `public` with RLS on, `neon data-api refresh-schema` run, the Data API advisor reports no unprotected tables, and `curl` with a test JWT returns only allowed rows.

---

## 4. Phase 2 — Auth: Managed Better Auth, email + password only

### 4.1 Neon setup

- [ ] Console → **Better Auth** → Enable Auth.
- [ ] Trusted origins: `neon neon-auth domain add http://localhost:3000` and the Vercel production origin.
- [ ] Data API → Configuration → `auth_provider = neon_auth`, `add_default_grants = true` (or grant manually per §3.2).
- [ ] Email/password on, email verification **off** initially (`requireEmailVerification: false`); OAuth providers off.
- [ ] Copy the **Auth base URL** and the **database HTTPS URL** (`https://ep-xxx.<region>.neon.tech/neondb`).

### 4.2 Client (`src/lib/neon.ts`, replaces `src/lib/supabase.ts`)

```ts
import { createClient } from "@neon/neon-js";
import { BetterAuthReactAdapter } from "@neon/neon-js/auth/react/adapters";
import type { Database } from "~/types/public.types";

const url = import.meta.env.VITE_NEON_URL; // https://ep-xxx.<region>.neon.tech/neondb
if (!url) throw new Error("Missing VITE_NEON_URL. Set it in your .env");

export const client = createClient<Database>(url, {
  auth: { adapter: BetterAuthReactAdapter() },
});
```

One client, one URL: the SDK derives the `neonauth` and `apirest` hosts. The React adapter is chosen so components can subscribe to session state; the imperative methods (`client.auth.signIn.email`) behave identically.

### 4.3 Auth calls used by the app

| Need | Call |
| --- | --- |
| Sign up | `client.auth.signUp.email({ email, password, name })` — `name` required; use the username field from the form |
| Sign in | `client.auth.signIn.email({ email, password, rememberMe: true })` |
| Current session | `client.auth.getSession()` → `{ data: { user, session } }`, `session.token` for function calls |
| Sign out | `client.auth.signOut()` |
| Forgot password | `client.auth.requestPasswordReset({ email, redirectTo })` |

Errors: auth methods **throw**; narrow with `isAuthError(error)` from `@neon/neon-js/auth` and map `invalid_credentials` etc. to Spanish `toast.error` copy.

### 4.4 Routes and guards

- `src/routes/__root.tsx`: drop `ClerkProvider`/`ClerkLoaded`, keep `Outlet` + `Toaster`. No provider is required for the auth client; add a small `SessionProvider` only if a `useSession` hook is wanted globally.
- `src/routes/auth/sign-in.tsx` and `sign-up.tsx`: replace the placeholders with real RHF + Zod forms (both are already dependencies) styled with shadcn `Input`/`Button`, Spanish copy, link between the two.
- New pathless layout `src/routes/_authed.tsx` guarding everything that needs a user:

```ts
export const Route = createFileRoute("/_authed")({
  beforeLoad: async ({ location }) => {
    const { data } = await client.auth.getSession();
    if (!data?.session) {
      throw redirect({ to: "/auth/sign-in", search: { redirectTo: location.href } });
    }
    return { user: data.user };
  },
});
```

- Move `index.tsx`, `search.tsx`, `notifications.tsx`, `my-profile/index.tsx`, `plans/**` under `_authed/`. **This is new behaviour** — today every route is public. Flag it as an intended change.
- Replace every `useUser()` with the session: `const { user } = Route.useRouteContext()` in guarded routes, or a `useSession()` hook in `src/lib/session.ts` (wrapping `client.auth.getSession()` + a subscribe/`useSyncExternalStore`; if the adapter's own hook name is confirmed against the installed version, use that instead and drop the wrapper).

**Exit criteria:** sign up → profile row created → sign in → session survives reload → sign out → guarded route redirects to sign-in. `select * from neon_auth."user"` shows the account.

---

## 5. Phase 3 — Data layer: stores move from Supabase to the Neon client

Mechanical mapping, store by store. `supabase` → `client` (`src/lib/supabase.ts` is deleted), `db: { schema: "weekendly" }` disappears (public).

| Store | Today | After |
| --- | --- | --- |
| `usePlans.fetchPlans` | `.from("plans").select("*, profiles:creator_id(*)").eq("status","activo").order("date")` | same query on `client`; RLS already hides non-active rows of other users |
| `usePlans.getPlanById` | same shape | unchanged apart from the client |
| `usePlans.getParticipants` | two round-trips (plan → profiles `.in("user_id", …)`) | `.from("profiles").select("*").in("user_id", ids)` — keep two trips, or one RPC if it shows up in profiling |
| `usePlans.createPlan` / `updatePlan` / `deletePlan` | `.insert/.update/.delete` | same, plus `creator_id` no longer sent by the client (`default auth.uid()`), and `date` as an ISO string into `timestamptz` |
| `usePlans.joinPlan` / `leavePlan` / `reportPlan` | client-side array rewrite | `client.rpc("join_plan" | "leave_plan" | "report_plan", { p_plan_id })`, then `set()` with the returned row |
| `useInvitations.getInvitationsByUserId` | embed `sender:profiles!invitations_sender_id_fkey(*)` | keep the same embedding aliases; both FKs exist, so PostgREST resolves them |
| `useInvitations.acceptInvitation` | two writes | `client.rpc("accept_invitation", { p_invitation_id })` |
| `useInvitations.rejectInvitation` / `createInvitation` | `.update` / `.insert` | unchanged apart from the client; `sender_id` comes from `auth.uid()` |
| `useComments.*` | embed `profiles (*)` | unchanged apart from the client |
| `useSearch.search` | `ilike` location, `eq` date, `overlaps` categories | `gte`/`lte` on the day range now that `date` is `timestamptz`; `overlaps` on `categories` stays |
| `useProfiles.*` | by `user_id` | unchanged; `fetchProfileById`/`currentProfile` read the signed-in user's row |

Notes:
- Store interfaces and `loading`/`isLoading` flags stay as they are — the components don't change.
- RLS errors surface as PostgREST errors in `error`; map `plan_full` / `plan_not_active` from the RPC into Spanish toasts.
- `src/routes/index.tsx` currently calls `fetchProfileById(user.id)`; that becomes the `ensureProfile` step from §3.4.

**Exit criteria:** feed, detail, join/leave, report, comments, notifications and search all work against Neon with no `supabase` import left (`grep -r "@supabase" src` → empty).

---

## 6. Phase 4 — Storage: Neon Object Storage via a Neon Function

### 6.1 Declare it in `neon.ts` (new file at repo root)

```ts
import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  functions: {
    upload: { name: "Weekendly uploads", source: "./functions/upload.ts" },
  },
  buckets: {
    "weekendly-public": { access: "public_read" }, // plan + profile images
  },
});
```

`neon deploy` provisions the bucket and the function, and injects `DATABASE_URL`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `NEON_AUTH_JWKS_URL`, `NEON_AUTH_BASE_URL` into the function at runtime. No secrets in `.env` for the function.

### 6.2 `functions/upload.ts`

```ts
import { Hono } from "hono";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const jwks = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL!));
const issuer = new URL(process.env.NEON_AUTH_BASE_URL!).origin;
const bucket = "weekendly-public";
const publicBase = `${process.env.AWS_ENDPOINT_URL_S3}/${bucket}`;

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  endpoint: process.env.AWS_ENDPOINT_URL_S3,
  forcePathStyle: true,
  requestChecksumCalculation: "WHEN_REQUIRED",
});

// Replace the second entry with the real production origin.
const ALLOWED_ORIGINS = new Set(["http://localhost:3000", "https://<production-origin>"]);
const app = new Hono();

app.options("*", (c) => c.body(null, 204));

app.post("/upload", async (c) => {
  const origin = c.req.header("origin") ?? "";
  if (!ALLOWED_ORIGINS.has(origin)) return c.text("forbidden origin", 403);

  const auth = c.req.header("authorization");
  if (!auth?.toLowerCase().startsWith("bearer ")) return c.text("unauthorized", 401);

  let userId: string;
  try {
    const { payload } = await jwtVerify(auth.slice(7), jwks, { issuer });
    userId = String(payload.sub);
  } catch {
    return c.text("unauthorized", 401);
  }

  const body = await c.req.parseBody();
  const file = body["file"];
  const folder = (body["folder"] as string) === "profiles" ? "profiles" : "plans";
  if (!(file instanceof File)) return c.text("missing file", 400);
  if (file.size > 8 * 1024 * 1024) return c.text("file too large", 413);

  const key = `${folder}/${userId}/${crypto.randomUUID()}`;
  await s3.send(
    new PutObjectCommand({ Bucket: bucket, Key: key, Body: file, ContentType: file.type })
  );
  return c.json({ url: `${publicBase}/${key}`, key });
});

export default app;
```

CORS headers for the real responses come from a small middleware that echoes the allowlisted origin (`Access-Control-Allow-Origin`, `Access-Control-Allow-Headers: authorization, content-type`, `Access-Control-Allow-Methods: GET, POST, OPTIONS`).

### 6.3 Client (`src/lib/storage.ts`)

```ts
export async function uploadImage(file: File, folder: "plans" | "profiles") {
  const { data } = await client.auth.getSession();
  const token = data?.session?.token;
  if (!token) throw new Error("not signed in");

  const body = new FormData();
  body.append("file", file);
  body.append("folder", folder);

  const res = await fetch(`${import.meta.env.VITE_NEON_UPLOAD_URL}/upload`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    body,
  });
  if (!res.ok) throw new Error(`upload failed: ${res.status}`);
  return (await res.json()) as { url: string; key: string };
}
```

`VITE_NEON_UPLOAD_URL` is the function's `invocation_url` from `neon functions get upload`. The JWT expires in ~15 minutes, so always read it from `getSession()` at upload time (the SDK refreshes it) — never cache it.

### 6.4 Cleanup of the old path

- Delete `src/server/cloudinary.ts` and the `CLOUDINARY_*` variables.
- Nothing calls Cloudinary today (no create-plan form exists), so this phase lands together with the `/plans/create` form and profile image editing — that is where `uploadImage` gets its first real caller.
- Bucket is `public_read`, so image URLs are stable and cacheable. Anything private later (e.g. ID documents for RENIEC) goes to a separate private bucket with presigned `GetObject` URLs, not into this one.

**Exit criteria:** signed-in upload returns a URL that renders in an `<img>`; an unauthenticated `curl` gets 401; a 10 MB file gets 413; the object appears in the Console's bucket view.

---

## 7. Phase 5 — Generated types (`src/types/public.types.ts`)

Rule: **generated file is the only source of row shapes.** Hand-written types are banned for anything that exists in Postgres.

### 7.1 The script

`@neon/neon-js` (client) does not ship the generator; the generator lives in `@neondatabase/neon-js` and writes `Database`, `Tables`, `TablesInsert`, `TablesUpdate`.

```jsonc
// package.json
{
  "scripts": {
    "types:gen": "bunx @neondatabase/neon-js@latest gen-types --db-url \"$DATABASE_URL_UNPOOLED\" --schema public --output src/types/public.types.ts",
    "types:check": "bun run types:gen && git diff --exit-code src/types/public.types.ts",
    "db:migrate": "bun run scripts/migrate.ts"
  }
}
```

- Uses the **direct/unpooled** connection string: `gen-types` introspects Postgres, it does not go through the Data API.
- `DATABASE_URL_UNPOOLED` is server-only and lives in `.env` (never `VITE_`, never committed).
- Run `bun run types:gen` after every migration and after any Data API schema-cache refresh; `bun run types:check` in CI (GitHub Actions) fails the build when the committed types drift from the DB.
- Keep `@neondatabase/neon-js` in `devDependencies` only — it exists purely to run the generator. The app imports `@neon/neon-js`.

### 7.2 What the frontend imports

```ts
// src/types/index.ts — aliases only, no declared row shapes
import type { Database, Tables, TablesInsert, TablesUpdate } from "./public.types";

export type Plan       = Tables<"plans">;
export type Profile    = Tables<"profiles">;
export type Comment    = Tables<"comments">;
export type Invitation = Tables<"invitations">;

export type NewPlan        = TablesInsert<"plans">;
export type PlanUpdate     = TablesUpdate<"plans">;
export type NewInvitation  = TablesInsert<"invitations">;

export type PlanStatus = Database["public"]["Enums"]["plan_status"];
export type InvitationStatus = Database["public"]["Enums"]["invitation_status"];
export type Gender = Database["public"]["Enums"]["gender"];
```

- `src/database.types.ts` (Supabase) is **deleted**; `src/types/public.types.ts` replaces it and is committed.
- `client = createClient<Database>(…)` gives autocomplete and query-result inference in every store.
- UI-only types (props, form state, `Category` chips, `ReniecResponse`) stay hand-written in `src/types/index.ts` — they are not tables.
- Nested embeds keep their shape: `select("*, profiles:creator_id(*)")` types the embed as `profiles` on the row; components keep using `plan.profiles?.username`.
- Store interfaces that return `Plan`/`Profile` keep working, because the aliases now resolve to generated types. Expect small fallout from `date` becoming `string` (timestamptz serializes to ISO string) and from nullable columns that used to be optional — fix at the call sites, not by loosening the generated file.

**Exit criteria:** `bun run types:check` is clean; no `interface Plan`/`interface Profile` left in the repo; a deliberate column rename in SQL + `types:gen` shows up as a type error in the stores.

---

## 8. Phase 6 — Cleanup

Delete:

| Path | Reason |
| --- | --- |
| `src/lib/supabase.ts` | replaced by `src/lib/neon.ts` |
| `src/database.types.ts` | replaced by `src/types/public.types.ts` |
| `src/server/cloudinary.ts`, `src/server/profile.ts` | Cloudinary gone; Clerk Backend API gone |
| `schema.ts`, `db.ts`, `drizzle.config.ts`, `migrations/` | no Drizzle |
| `supabase/.temp/**` | no Supabase |

Remove dependencies: `@supabase/supabase-js`, `@clerk/clerk-react`, `drizzle-orm`, `drizzle-kit`, `@neondatabase/serverless`. Add: `@neon/neon-js`, `@neon/config`, `@neon/functions` (functions only), `hono`, `jose`, `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`; dev: `@neondatabase/neon-js`, `@types/...` as needed.

Rewrite `.env.example`:

```dotenv
# Neon (client) — https://ep-xxx.<region>.neon.tech/neondb
VITE_NEON_URL=
# Neon Function invocation URL (uploads)
VITE_NEON_UPLOAD_URL=

# Server-only
DATABASE_URL=
DATABASE_URL_UNPOOLED=          # migrations + gen-types

# Unchanged
API_RENIEC_TOKEN=
NOTION_API_KEY=
NOTION_DATABASE_ID=
```

Also update: `README.md` (stack + setup), `AGENTS.md` stack table (§0) and the connection-flow section, `PROJECT.md` (routes/data model/env), `vercel.json` (add the two `VITE_NEON_*` vars to the Vercel project; `DATABASE_URL*` only where the build needs them — `types:gen` runs locally/CI, not on Vercel).

---

## 9. Phase 7 — Verification

Manual QA matrix, run on a preview branch before merging:

| Flow | Checks |
| --- | --- |
| Sign-up | duplicate email rejected, weak password rejected, profile row created |
| Sign-in / out | session persists across reload, guard redirects when signed out |
| Feed | only `activo` plans, ordered by `date`, category filter works |
| Search | location `ilike`, category `overlaps`, date range on the new `timestamptz` |
| Plan detail | organizer link, participants dialog, comments (10 newest) |
| Join | `plan_full` and `plan_not_active` show the right Spanish toast; concurrent joins can't exceed `max_participants` |
| Leave / report | row updates, `reports > 10` banner appears |
| Invitations | request on a private plan, accept adds sender to participants atomically, reject clears it |
| Upload | image renders from `public_read` URL; 401/403/413 paths |
| RLS negative tests | as user A, `select` B's private plan → empty; `update` B's plan → 0 rows; `insert` comment as B → error |

CI (GitHub Actions): `bun install`, `bun run types:check`, typecheck, `bun run build`. No deploy step beyond Vercel's existing integration.

---

## 10. Risks and gotchas

| Risk | Mitigation |
| --- | --- |
| **RLS misconfiguration exposes data** — the Data API has no permission layer of its own | Enable RLS on every table in the same migration that creates it; run the Data API advisor; negative tests in §9; `anonymous` gets no grants |
| Schema cache is stale after a migration | `neon data-api refresh-schema` (or any settings PATCH) is part of the migration checklist |
| JWT lifetime ~15 min | Always obtain the token at call time via `getSession()`; never store it in Zustand/localStorage |
| Existing password users can't be migrated (different hashing) | Accepted: **no data migration**, pre-launch cutover. Accounts are recreated with email + password; content is fresh |
| `date` type change ripples through stores and UI | Do it in phase 1 with the schema, not later; `new Date(plan.date)` keeps working with ISO strings |
| Array-based `participants` is still denormalized | RPCs make the writes atomic; a join table is the eventual fix, out of scope here |
| No realtime | Current app has none (optimistic `set()` after writes); keep that model. Neon Realtime is a later, optional add-on |
| Functions/Object Storage are region-limited | Create the project in `aws-us-east-2` / `us-east-1` / `eu-central-1` / `ap-southeast-1` from the start; moving regions later means a new project |
| Uploads are a public URL, unauthenticated reads | `public_read` bucket is intentional for plan images; anything sensitive goes to a private bucket with presigned URLs |
| Free plan storage 5 GB, rate limiting under load | Compress client-side before upload; add a CDN in front of `public_read` if reads get heavy |
| Two auth systems in the tree during migration | Do phase 2 on the branch and delete Clerk in the same PR that flips the routes |

---

## 11. Effort and order

| Phase | Scope | Estimate |
| --- | --- | --- |
| 0 | Prep, Neon project, `neon link` | 0.5 d |
| 1 | SQL schema, RLS, RPCs, migration script | 1.0 d |
| 2 | Auth: client, sign-in/up forms, guards, profile bootstrap | 1.0 d |
| 3 | Stores → Neon client, RPC wiring | 1.5 d |
| 4 | `neon.ts`, upload function, storage lib | 1.0 d |
| 5 | Types script, aliases, CI check | 0.5 d |
| 6 | Cleanup, deps, env, docs | 0.5 d |
| 7 | QA matrix, preview, merge | 0.5 d |
| **Total** | | **~6.5 d** |

Order matters: **1 → 2 → 3 → 5 → 4 → 6 → 7**. Types (5) come before storage (4) because the upload result feeds `plans.image_url`, and every store edit in 3 should already be type-checked against generated types.

---

## 12. Out of scope

- Realtime subscriptions, presence, WebSockets.
- OAuth providers, email verification, 2FA (email/password only for now).
- Migrating existing Supabase rows into Neon. **Decided: no data migration** — the Neon database starts empty, with fresh accounts and content (see "No data migration, fresh database").
- Moving `reniec.ts` / `feedback.ts` onto Neon Functions (they stay TanStack server functions).
- A `participants` join table and any other normalization beyond what §3 lists.
