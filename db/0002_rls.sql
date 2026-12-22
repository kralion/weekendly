-- db/0002_rls.sql
-- Grants + RLS. The Data API has no permission layer of its own: GRANTs and these
-- policies are the only authorization. Nothing is granted to `anonymous`.
begin;

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;
revoke all on all tables in schema public from anonymous;

alter table public.profiles enable row level security;
create policy profiles_read on public.profiles for select to authenticated
  using (true);
create policy profiles_insert on public.profiles for insert to authenticated
  with check (auth.uid() = user_id);
create policy profiles_update on public.profiles for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.plans enable row level security;
create policy plans_read on public.plans for select to authenticated
  using (status = 'activo' or creator_id = auth.uid() or auth.uid() = any (participants));
create policy plans_insert on public.plans for insert to authenticated
  with check (creator_id = auth.uid());
create policy plans_update_own on public.plans for update to authenticated
  using (creator_id = auth.uid()) with check (creator_id = auth.uid());
create policy plans_delete_own on public.plans for delete to authenticated
  using (creator_id = auth.uid());

alter table public.comments enable row level security;
create policy comments_read on public.comments for select to authenticated
  using (true);
create policy comments_insert on public.comments for insert to authenticated
  with check (user_id = auth.uid());

alter table public.invitations enable row level security;
create policy invitations_read on public.invitations for select to authenticated
  using (receiver_id = auth.uid() or sender_id = auth.uid());
create policy invitations_insert on public.invitations for insert to authenticated
  with check (sender_id = auth.uid());
create policy invitations_update on public.invitations for update to authenticated
  using (receiver_id = auth.uid() or sender_id = auth.uid());

commit;
