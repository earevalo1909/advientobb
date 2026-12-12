-- UN DICIEMBRE PARA TI
-- Esquema inicial para Supabase Free. Ejecutar completo en SQL Editor.
-- IMPORTANTE: Nunca poner la service_role key en la web.

create extension if not exists pgcrypto;
create schema if not exists extensions;
create extension if not exists unaccent with schema extensions;

-- 1. Perfiles y configuración del proyecto
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Invitado',
  role text not null default 'participant' check (role in ('admin','participant')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1), 'Invitado'),
    'participant'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute procedure public.handle_new_user();

create table if not exists public.app_settings (
  id boolean primary key default true check (id = true),
  campaign_year integer not null default 2026 check (campaign_year between 2024 and 2100),
  timezone text not null default 'America/Lima',
  admin_user_id uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.app_settings(id, campaign_year, timezone)
values (true, 2026, 'America/Lima')
on conflict (id) do nothing;

create or replace function public.is_project_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

create or replace function public.is_project_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','participant'));
$$;

-- 2. Calendario de 31 días
create table if not exists public.calendar_days (
  id uuid primary key default gen_random_uuid(),
  day_number integer not null unique check (day_number between 1 and 31),
  title text not null,
  subtitle text,
  intro text,
  day_theme text not null default 'christmas' check (day_theme in ('christmas','new-year')),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.calendar_days(day_number,title,subtitle,intro,day_theme,is_published) values
(1,'Una carta para ti','El misterio de los 24 recuerdos','Hoy comienza una pequeña aventura. No tienes que hacer nada perfecto: solo abrir la puerta y dejarte sorprender.','christmas',true),
(2,'Nuestro primer recuerdo','El misterio de los 24 recuerdos','Hay momentos que se quedan con nosotros incluso cuando el día termina. Hoy vamos a volver a uno de ellos.','christmas',true),
(3,'La canción que nos encuentra','El misterio de los 24 recuerdos','Algunas canciones parecen guardar palabras que a veces no sabemos decir. Escucha con el corazón.','christmas',true),
(4,'El código de los dos','El misterio de los 24 recuerdos','Una pista, un código y una pequeña parte de nuestra historia por descubrir.','christmas',true),
(5,'Un secreto entre fotografías','El misterio de los 24 recuerdos','Observa con cuidado. A veces una imagen guarda más de lo que muestra.','christmas',true),
(6,'Un regalo invisible','El misterio de los 24 recuerdos','Hay regalos que no se envuelven: se sienten, se recuerdan y se comparten.','christmas',true),
(7,'El recuerdo escondido','El misterio de los 24 recuerdos','Hoy la memoria será la llave. Piensa en un momento que haya dejado huella.','christmas',true),
(8,'Una voz para guardar','El misterio de los 24 recuerdos','Hay palabras que merecen escucharse más de una vez.','christmas',true),
(9,'¿Cuánto me conoces?','El misterio de los 24 recuerdos','Una pequeña prueba para descubrir cuánto sabemos de la persona que tenemos cerca.','christmas',true),
(10,'Nuestra banda sonora','El misterio de los 24 recuerdos','Una melodía puede convertirse en un lugar al que siempre queremos volver.','christmas',true),
(11,'Cinco cosas que amo de ti','El misterio de los 24 recuerdos','Hoy las palabras tendrán el protagonismo.','christmas',true),
(12,'Un rompecabezas de nosotros','El misterio de los 24 recuerdos','Cada pieza importa. Juntas forman algo mucho más grande.','christmas',true),
(13,'Una pregunta pendiente','El misterio de los 24 recuerdos','A veces una buena pregunta abre una conversación hermosa.','christmas',true),
(14,'El mensaje entre las estrellas','El misterio de los 24 recuerdos','Mira más allá de lo evidente: hay un mensaje esperando ser descifrado.','christmas',true),
(15,'Nuestra próxima aventura','El misterio de los 24 recuerdos','Imaginemos lugares, experiencias y pequeños planes para compartir.','christmas',true),
(16,'Una historia para reír','El misterio de los 24 recuerdos','No todo tiene que ser solemne: hoy toca recordar aquello que todavía nos hace reír.','christmas',true),
(17,'Una carta al futuro','El misterio de los 24 recuerdos','Escribe unas palabras que te gustaría volver a leer algún día.','christmas',true),
(18,'Un cupón especial','El misterio de los 24 recuerdos','Una recompensa pequeña, pensada con cariño.','christmas',true),
(19,'La búsqueda del tesoro','El misterio de los 24 recuerdos','Sigue las pistas. Cada hallazgo te acerca un poco más al secreto.','christmas',true),
(20,'Nuestros sueños compartidos','El misterio de los 24 recuerdos','Hoy toca imaginar todo lo bonito que todavía podemos construir.','christmas',true),
(21,'El desafío de la memoria','El misterio de los 24 recuerdos','¿Qué detalles recordamos de nuestra propia historia?','christmas',true),
(22,'Una melodía con una pista','El misterio de los 24 recuerdos','Escucha con atención. Tal vez la canción tenga algo más que música.','christmas',true),
(23,'Los fragmentos del misterio','El misterio de los 24 recuerdos','Reúne lo que has descubierto. El final está más cerca.','christmas',true),
(24,'El regalo que guarda nuestra historia','El misterio de los 24 recuerdos','Hoy se abre el último regalo de esta primera aventura: una recopilación de nuestros momentos.','christmas',true),
(25,'Después de la magia','Nuestra historia continúa','La Navidad pasa, pero lo que compartimos permanece. Hoy guardamos un momento para agradecer.','new-year',true),
(26,'Nuestro año en recuerdos','Nuestra historia continúa','Volvamos a los momentos que hicieron especial este año.','new-year',true),
(27,'Gracias por existir en mi historia','Nuestra historia continúa','Una oportunidad para agradecer las pequeñas y grandes cosas que vivimos.','new-year',true),
(28,'Nuestros sueños','Nuestra historia continúa','Imaginemos destinos, experiencias y metas que nos gustaría alcanzar.','new-year',true),
(29,'Una promesa para el futuro','Nuestra historia continúa','Cada uno puede escribir compromisos sinceros para cuidar lo que estamos construyendo.','new-year',true),
(30,'Nuestra lista de 12 deseos','Nuestra historia continúa','Doce meses, doce deseos y dos miradas que se encuentran en un mismo año.','new-year',true),
(31,'Un nuevo capítulo comienza','Nuestra historia continúa','Llegamos al último capítulo del calendario, pero no al final de nuestra historia. Lo mejor todavía está por escribirse.','new-year',true)
on conflict (day_number) do nothing;

create or replace function public.is_day_unlocked(p_day_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_day integer;
  v_year integer;
  v_timezone text;
begin
  if public.is_project_admin() then return true; end if;
  if not public.is_project_member() then return false; end if;
  select d.day_number into v_day from public.calendar_days d where d.id = p_day_id and d.is_published = true;
  if v_day is null then return false; end if;
  select s.campaign_year, s.timezone into v_year, v_timezone from public.app_settings s where s.id = true;
  if v_year is null then return false; end if;
  return (timezone(coalesce(v_timezone,'America/Lima'), now())::date >= make_date(v_year,12,v_day));
end;
$$;

-- 3. Progreso de cada participante
create table if not exists public.day_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day_id uuid not null references public.calendar_days(id) on delete cascade,
  opened_at timestamptz,
  completed_at timestamptz,
  primary key(user_id, day_id)
);

-- 4. Contenido de cada día: cartas, notas, fotos, recompensas y video final
create table if not exists public.day_content (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.calendar_days(id) on delete cascade,
  content_type text not null check (content_type in ('letter','note','memory','gallery','reward','video','audio')),
  title text,
  body text,
  media_path text,
  sort_order bigint not null default 0,
  created_at timestamptz not null default now()
);

-- 5. Biblioteca de canciones y asignación aleatoria sin repetición por ciclo
create table if not exists public.music_tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist text,
  storage_path text not null,
  cover_path text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.day_music_assignments (
  day_id uuid primary key references public.calendar_days(id) on delete cascade,
  track_id uuid not null references public.music_tracks(id) on delete restrict,
  cycle_no integer not null default 1,
  assigned_at timestamptz not null default now()
);

create or replace function public.assign_daily_track(p_day_id uuid)
returns table(track_id uuid, cycle_no integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_track uuid;
  v_existing_cycle integer;
  v_cycle integer;
begin
  if not public.is_project_member() then raise exception 'Acceso no autorizado'; end if;
  if not public.is_day_unlocked(p_day_id) then raise exception 'Este día todavía no está disponible'; end if;
  perform pg_advisory_xact_lock(hashtext('un-diciembre-para-ti-daily-music'));

  select a.track_id, a.cycle_no into v_track, v_existing_cycle
  from public.day_music_assignments a where a.day_id = p_day_id;
  if found then
    return query select v_track, v_existing_cycle;
    return;
  end if;

  select coalesce(max(a.cycle_no),1) into v_cycle from public.day_music_assignments a;
  select t.id into v_track
  from public.music_tracks t
  where t.active = true
    and not exists (
      select 1 from public.day_music_assignments a
      where a.track_id = t.id and a.cycle_no = v_cycle
    )
  order by random() limit 1;

  if v_track is null then
    v_cycle := v_cycle + 1;
    select t.id into v_track from public.music_tracks t where t.active = true order by random() limit 1;
  end if;
  if v_track is null then return; end if;

  insert into public.day_music_assignments(day_id,track_id,cycle_no) values(p_day_id,v_track,v_cycle);
  return query select v_track, v_cycle;
end;
$$;

-- 6. Acertijos. Las soluciones se guardan separadas y nunca se muestran al participante.
create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.calendar_days(id) on delete cascade,
  title text not null,
  prompt text not null,
  hints text[] not null default '{}',
  difficulty text not null default 'Intermedia',
  sort_order bigint not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.challenge_solutions (
  challenge_id uuid primary key references public.challenges(id) on delete cascade,
  accepted_answers text[] not null,
  explanation text
);
create table if not exists public.challenge_submissions (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  answer text not null,
  is_correct boolean not null default false,
  attempted_at timestamptz not null default now()
);

create or replace function public.submit_challenge_answer(p_challenge_id uuid, p_answer text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_day_id uuid;
  v_correct boolean := false;
  v_explanation text;
  v_attempts integer;
  v_user_answer text;
begin
  if not public.is_project_member() then raise exception 'Acceso no autorizado'; end if;
  if public.is_project_admin() then raise exception 'El administrador no participa en los intentos'; end if;
  select c.day_id into v_day_id from public.challenges c where c.id = p_challenge_id;
  if v_day_id is null or not public.is_day_unlocked(v_day_id) then raise exception 'Este desafío todavía no está disponible'; end if;
  v_user_answer := lower(regexp_replace(extensions.unaccent(trim(coalesce(p_answer,''))), '[^a-zA-Z0-9]+', '', 'g'));
  if v_user_answer = '' then raise exception 'Escribe una respuesta'; end if;

  select exists(
    select 1 from public.challenge_solutions s,
         unnest(s.accepted_answers) as accepted(answer)
    where s.challenge_id = p_challenge_id
      and lower(regexp_replace(extensions.unaccent(trim(accepted.answer)), '[^a-zA-Z0-9]+', '', 'g')) = v_user_answer
  ) into v_correct;
  select s.explanation into v_explanation
  from public.challenge_solutions s where s.challenge_id = p_challenge_id;

  insert into public.challenge_submissions(challenge_id,user_id,answer,is_correct)
  values(p_challenge_id,auth.uid(),p_answer,v_correct);
  select count(*) into v_attempts from public.challenge_submissions cs where cs.challenge_id=p_challenge_id and cs.user_id=auth.uid();
  if v_correct then
    insert into public.day_progress(user_id,day_id,opened_at,completed_at)
    values(auth.uid(),v_day_id,now(),now())
    on conflict(user_id,day_id) do update set completed_at=now();
  end if;
  return jsonb_build_object('is_correct',v_correct,'attempts_count',v_attempts,'explanation',case when v_correct then v_explanation else null end);
end;
$$;

-- 7. Actividades compartidas: la pareja ve la respuesta del administrador solo cuando se publica.
create table if not exists public.day_activities (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.calendar_days(id) on delete cascade,
  title text not null,
  prompt text,
  sort_order bigint not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.activity_responses (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.day_activities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  answer text not null,
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  unique(activity_id,user_id)
);

-- 8. Álbum compartido
create table if not exists public.shared_memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  caption text not null,
  media_path text,
  created_at timestamptz not null default now()
);

-- 9. Row Level Security
alter table public.profiles enable row level security;
alter table public.app_settings enable row level security;
alter table public.calendar_days enable row level security;
alter table public.day_progress enable row level security;
alter table public.day_content enable row level security;
alter table public.music_tracks enable row level security;
alter table public.day_music_assignments enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_solutions enable row level security;
alter table public.challenge_submissions enable row level security;
alter table public.day_activities enable row level security;
alter table public.activity_responses enable row level security;
alter table public.shared_memories enable row level security;

-- Perfiles: cada cuenta ve su perfil; el administrador ve los perfiles del proyecto.
drop policy if exists "profiles self or admin read" on public.profiles;
create policy "profiles self or admin read" on public.profiles for select to authenticated
using (id = auth.uid() or public.is_project_admin());

-- Configuración: lectura para integrantes, cambios solo para administrador.
drop policy if exists "settings members read" on public.app_settings;
create policy "settings members read" on public.app_settings for select to authenticated using (public.is_project_member());
drop policy if exists "settings admin update" on public.app_settings;
create policy "settings admin update" on public.app_settings for update to authenticated using (public.is_project_admin()) with check (public.is_project_admin());

-- El calendario solo expone títulos y estructura general; los contenidos se protegen aparte.
drop policy if exists "calendar members read" on public.calendar_days;
create policy "calendar members read" on public.calendar_days for select to authenticated using (public.is_project_member());
drop policy if exists "calendar admin manage" on public.calendar_days;
create policy "calendar admin manage" on public.calendar_days for all to authenticated using (public.is_project_admin()) with check (public.is_project_admin());

-- Progreso individual; administrador puede supervisar ambos usuarios.
drop policy if exists "progress self or admin read" on public.day_progress;
create policy "progress self or admin read" on public.day_progress for select to authenticated using (user_id=auth.uid() or public.is_project_admin());
drop policy if exists "progress self insert" on public.day_progress;
create policy "progress self insert" on public.day_progress for insert to authenticated with check (user_id=auth.uid() and public.is_project_member() and (public.is_project_admin() or public.is_day_unlocked(day_id)));
drop policy if exists "progress self update" on public.day_progress;
create policy "progress self update" on public.day_progress for update to authenticated using (user_id=auth.uid() or public.is_project_admin()) with check (user_id=auth.uid() or public.is_project_admin());

-- Contenido de los días: solo se lee al desbloquearse, el administrador lo gestiona.
drop policy if exists "day content unlocked read" on public.day_content;
create policy "day content unlocked read" on public.day_content for select to authenticated using (public.is_project_admin() or public.is_day_unlocked(day_id));
drop policy if exists "day content admin manage" on public.day_content;
create policy "day content admin manage" on public.day_content for all to authenticated using (public.is_project_admin()) with check (public.is_project_admin());

-- Biblioteca musical: biblioteca completa solo para admin; participante ve canciones asignadas a días disponibles.
drop policy if exists "music tracks admin or assigned read" on public.music_tracks;
create policy "music tracks admin or assigned read" on public.music_tracks for select to authenticated using (
  public.is_project_admin() or exists (
    select 1 from public.day_music_assignments a
    where a.track_id=music_tracks.id and public.is_day_unlocked(a.day_id)
  )
);
drop policy if exists "music tracks admin manage" on public.music_tracks;
create policy "music tracks admin manage" on public.music_tracks for all to authenticated using (public.is_project_admin()) with check (public.is_project_admin());

drop policy if exists "assignments member read" on public.day_music_assignments;
create policy "assignments member read" on public.day_music_assignments for select to authenticated using (public.is_project_admin() or public.is_day_unlocked(day_id));

-- Acertijos visibles solo desde el día abierto. Soluciones: administrador exclusivamente.
drop policy if exists "challenges unlocked read" on public.challenges;
create policy "challenges unlocked read" on public.challenges for select to authenticated using (public.is_project_admin() or public.is_day_unlocked(day_id));
drop policy if exists "challenges admin manage" on public.challenges;
create policy "challenges admin manage" on public.challenges for all to authenticated using (public.is_project_admin()) with check (public.is_project_admin());
drop policy if exists "solutions admin only" on public.challenge_solutions;
create policy "solutions admin only" on public.challenge_solutions for all to authenticated using (public.is_project_admin()) with check (public.is_project_admin());
drop policy if exists "submissions self or admin read" on public.challenge_submissions;
create policy "submissions self or admin read" on public.challenge_submissions for select to authenticated using (user_id=auth.uid() or public.is_project_admin());
-- No se permite insertar directamente: se usa submit_challenge_answer para validar sin revelar respuestas.

-- Actividades: aparecen al desbloquear el día.
drop policy if exists "activities unlocked read" on public.day_activities;
create policy "activities unlocked read" on public.day_activities for select to authenticated using (public.is_project_admin() or public.is_day_unlocked(day_id));
drop policy if exists "activities admin manage" on public.day_activities;
create policy "activities admin manage" on public.day_activities for all to authenticated using (public.is_project_admin()) with check (public.is_project_admin());

-- La persona ve sus respuestas y las del admin que ya estén publicadas. Admin ve ambas.
drop policy if exists "activity responses visibility" on public.activity_responses;
create policy "activity responses visibility" on public.activity_responses for select to authenticated using (
  exists (select 1 from public.day_activities da where da.id=activity_responses.activity_id and public.is_day_unlocked(da.day_id))
  and (
    public.is_project_admin()
    or user_id=auth.uid()
    or (published_at is not null and exists (
      select 1 from public.profiles p where p.id=activity_responses.user_id and p.role='admin'
    ))
  )
);
drop policy if exists "activity response insert self" on public.activity_responses;
create policy "activity response insert self" on public.activity_responses for insert to authenticated with check (
  user_id=auth.uid() and public.is_project_member() and (public.is_project_admin() or exists (
    select 1 from public.day_activities da where da.id=activity_responses.activity_id and public.is_day_unlocked(da.day_id)
  ))
);
drop policy if exists "activity response update self or admin" on public.activity_responses;
create policy "activity response update self or admin" on public.activity_responses for update to authenticated
using (user_id=auth.uid() or public.is_project_admin())
with check ((user_id=auth.uid() and (public.is_project_admin() or exists (select 1 from public.day_activities da where da.id=activity_responses.activity_id and public.is_day_unlocked(da.day_id)))) or public.is_project_admin());

-- Recuerdos visibles para los dos; cada integrante agrega sus propias imágenes.
drop policy if exists "memories members read" on public.shared_memories;
create policy "memories members read" on public.shared_memories for select to authenticated using (public.is_project_member());
drop policy if exists "memories self insert" on public.shared_memories;
create policy "memories self insert" on public.shared_memories for insert to authenticated with check (user_id=auth.uid() and public.is_project_member());
drop policy if exists "memories self or admin delete" on public.shared_memories;
create policy "memories self or admin delete" on public.shared_memories for delete to authenticated using (user_id=auth.uid() or public.is_project_admin());

-- 10. Almacenamiento privado. Archivos disponibles solo para integrantes autenticados.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values
('advent-media','advent-media',false,52428800,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','application/pdf']),
('advent-audio','advent-audio',false,52428800,array['audio/mpeg','audio/mp3','audio/mp4','audio/aac','audio/ogg','audio/wav'])
on conflict (id) do nothing;

drop policy if exists "project media authenticated read" on storage.objects;
create policy "project media authenticated read" on storage.objects for select to authenticated
using (
  public.is_project_admin()
  or (
    public.is_project_member() and bucket_id = 'advent-media' and (
      exists (select 1 from public.shared_memories m where m.media_path = storage.objects.name)
      or exists (select 1 from public.day_content dc where dc.media_path = storage.objects.name and public.is_day_unlocked(dc.day_id))
      or exists (
        select 1 from public.music_tracks t join public.day_music_assignments a on a.track_id=t.id
        where t.cover_path = storage.objects.name and public.is_day_unlocked(a.day_id)
      )
    )
  )
  or (
    public.is_project_member() and bucket_id = 'advent-audio' and (
      exists (
        select 1 from public.music_tracks t join public.day_music_assignments a on a.track_id=t.id
        where t.storage_path = storage.objects.name and public.is_day_unlocked(a.day_id)
      )
      or exists (select 1 from public.day_content dc where dc.media_path = storage.objects.name and dc.content_type='audio' and public.is_day_unlocked(dc.day_id))
    )
  )
);
drop policy if exists "project media admin upload" on storage.objects;
create policy "project media admin upload" on storage.objects for insert to authenticated
with check (bucket_id in ('advent-media','advent-audio') and public.is_project_admin());
drop policy if exists "project members upload memory photos" on storage.objects;
create policy "project members upload memory photos" on storage.objects for insert to authenticated
with check (bucket_id = 'advent-media' and name like 'memories/%' and public.is_project_member());
drop policy if exists "project media admin update" on storage.objects;
create policy "project media admin update" on storage.objects for update to authenticated
using (bucket_id in ('advent-media','advent-audio') and public.is_project_admin())
with check (bucket_id in ('advent-media','advent-audio') and public.is_project_admin());
drop policy if exists "project media admin delete" on storage.objects;
create policy "project media admin delete" on storage.objects for delete to authenticated
using (bucket_id in ('advent-media','advent-audio') and public.is_project_admin());

-- 11. Permisos de ejecución de funciones
revoke all on function public.assign_daily_track(uuid) from public;
grant execute on function public.assign_daily_track(uuid) to authenticated;
revoke all on function public.submit_challenge_answer(uuid,text) from public;
grant execute on function public.submit_challenge_answer(uuid,text) to authenticated;

-- 12. Acceso a tablas (RLS sigue decidiendo las filas visibles)
grant usage on schema public to authenticated;
grant select on public.profiles, public.app_settings, public.calendar_days, public.day_progress,
  public.day_content, public.music_tracks, public.day_music_assignments, public.challenges,
  public.challenge_submissions, public.day_activities, public.activity_responses, public.shared_memories
  to authenticated;
grant update on public.app_settings to authenticated;
grant insert, update on public.day_progress to authenticated;
grant insert, update, delete on public.calendar_days, public.day_content, public.music_tracks,
  public.challenges, public.challenge_solutions, public.day_activities to authenticated;
grant insert, update on public.activity_responses to authenticated;
grant insert, delete on public.shared_memories to authenticated;

-- FIN. Después de crear las dos cuentas en Authentication > Users,
-- marca como administrador solo tu perfil ejecutando (reemplaza UUID):
-- update public.profiles set role='admin', display_name='Eduardo' where id='UUID_DE_TU_CUENTA';
-- update public.app_settings set admin_user_id='UUID_DE_TU_CUENTA', campaign_year=2026 where id=true;
