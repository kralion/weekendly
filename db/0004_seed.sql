-- db/0004_seed.sql — optional demo rows; run AFTER at least one account exists.
-- Re-runnable: on conflict do nothing / where not exists.
begin;

insert into public.profiles (user_id, username, bio, residency, hobbies)
select id, 'demo_' || left(id::text, 8), 'Perfil de prueba', 'Lima', array['Cine', 'Música']
from neon_auth."user"
on conflict (user_id) do nothing;

insert into public.plans (creator_id, title, description, categories, location, date, max_participants, is_private)
select p.user_id, 'Cine de domingo', 'Función de tarde, entradas por confirmar.',
       array['Cine', 'Ocio'], 'Lima', now() + interval '3 days', 6, false
from public.profiles p
where not exists (select 1 from public.plans where title = 'Cine de domingo');

commit;

-- verification
select count(*) as profiles from public.profiles;
select count(*) as plans, count(*) filter (where status = 'activo') as active from public.plans;
