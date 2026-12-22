-- db/0003_rpc.sql
-- Atomic writes for participants/reports and invitations. These are security
-- definer on purpose: plans_update_own lets only the creator update a plan, so
-- participants changes go through these functions, never a client-side array rewrite.
begin;

create or replace function public.join_plan(p_plan_id uuid)
returns public.plans language plpgsql security definer set search_path = public, pg_temp as $$
declare v_plan public.plans; v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthenticated'; end if;
  select * into v_plan from public.plans where id = p_plan_id for update;
  if not found then raise exception 'plan_not_found'; end if;
  if v_plan.status <> 'activo' then raise exception 'plan_not_active'; end if;
  if v_uid = v_plan.creator_id or v_uid = any (v_plan.participants) then return v_plan; end if;
  if coalesce(array_length(v_plan.participants, 1), 0) >= v_plan.max_participants then
    raise exception 'plan_full';
  end if;
  update public.plans set participants = participants || v_uid, updated_at = now()
   where id = p_plan_id returning * into v_plan;
  return v_plan;
end $$;

create or replace function public.leave_plan(p_plan_id uuid)
returns public.plans language plpgsql security definer set search_path = public, pg_temp as $$
declare v_plan public.plans; v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthenticated'; end if;
  update public.plans
     set participants = array_remove(participants, v_uid), updated_at = now()
   where id = p_plan_id and v_uid <> creator_id
  returning * into v_plan;
  if not found then raise exception 'plan_not_found'; end if;
  return v_plan;
end $$;

create or replace function public.report_plan(p_plan_id uuid)
returns public.plans language plpgsql security definer set search_path = public, pg_temp as $$
declare v_plan public.plans;
begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;
  update public.plans set reports = reports + 1
   where id = p_plan_id returning * into v_plan;
  if not found then raise exception 'plan_not_found'; end if;
  return v_plan;
end $$;

create or replace function public.accept_invitation(p_invitation_id bigint)
returns public.invitations language plpgsql security definer set search_path = public, pg_temp as $$
declare v_inv public.invitations;
begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;
  select * into v_inv from public.invitations
   where id = p_invitation_id and receiver_id = auth.uid() and status = 'pending'
   for update;
  if not found then raise exception 'invitation_not_found'; end if;
  update public.invitations set status = 'accepted' where id = p_invitation_id
   returning * into v_inv;
  update public.plans
     set participants = case when v_inv.sender_id = any (participants)
                             then participants else participants || v_inv.sender_id end,
         updated_at = now()
   where id = v_inv.plan_id;
  return v_inv;
end $$;

grant execute on function public.join_plan(uuid), public.leave_plan(uuid),
  public.report_plan(uuid), public.accept_invitation(bigint) to authenticated;

commit;
