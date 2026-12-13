-- UN DICIEMBRE PARA TI
-- Migración: elegir una canción al iniciar sesión, no al abrir una fecha.
-- Ejecutar UNA VEZ en Supabase > SQL Editor después de actualizar los archivos de la web.
-- Es idempotente: puede ejecutarse nuevamente sin duplicar tablas ni políticas.

-- 1. Una selección musical por sesión autenticada.
create table if not exists public.login_music_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  assignment_key uuid not null,
  track_id uuid not null references public.music_tracks(id) on delete restrict,
  cycle_no integer not null default 1,
  assigned_at timestamptz not null default now(),
  unique (user_id, assignment_key)
);

create index if not exists login_music_assignments_cycle_track_idx
  on public.login_music_assignments(cycle_no, track_id);

alter table public.login_music_assignments enable row level security;

drop policy if exists "login music assignment owner or admin read" on public.login_music_assignments;
create policy "login music assignment owner or admin read"
  on public.login_music_assignments
  for select to authenticated
  using (user_id = auth.uid() or public.is_project_admin());

-- 2. La función elige una canción activa por sesión.
-- No revela el catálogo completo ni permite que el navegador elija canciones no asignadas.
create or replace function public.assign_login_track(p_assignment_key uuid)
returns table (
  track_id uuid,
  title text,
  artist text,
  storage_path text,
  cycle_no integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_track_id uuid;
  v_cycle_no integer;
begin
  if v_user_id is null or not public.is_project_member() then
    raise exception 'Acceso no autorizado';
  end if;
  if p_assignment_key is null then
    raise exception 'La clave de asignación es obligatoria';
  end if;

  -- Evita que dos accesos simultáneos consuman la misma canción del ciclo.
  perform pg_advisory_xact_lock(hashtext('un-diciembre-para-ti-login-music-cycle'));

  -- Si la página se recarga dentro de la misma pestaña, devuelve la misma canción.
  select a.track_id, a.cycle_no
    into v_track_id, v_cycle_no
  from public.login_music_assignments a
  where a.user_id = v_user_id
    and a.assignment_key = p_assignment_key;

  if found then
    return query
      select t.id, t.title, t.artist, t.storage_path, a.cycle_no
      from public.login_music_assignments a
      join public.music_tracks t on t.id = a.track_id
      where a.user_id = v_user_id
        and a.assignment_key = p_assignment_key;
    return;
  end if;

  -- Cada canción se utiliza una vez por ciclo de accesos de la pareja.
  select coalesce(max(a.cycle_no), 1)
    into v_cycle_no
  from public.login_music_assignments a;

  select t.id
    into v_track_id
  from public.music_tracks t
  where t.active = true
    and not exists (
      select 1
      from public.login_music_assignments a
      where a.track_id = t.id
        and a.cycle_no = v_cycle_no
    )
  order by random()
  limit 1;

  -- Cuando se agotan las canciones activas, comienza un nuevo ciclo.
  if v_track_id is null then
    v_cycle_no := v_cycle_no + 1;
    select t.id
      into v_track_id
    from public.music_tracks t
    where t.active = true
    order by random()
    limit 1;
  end if;

  -- Biblioteca vacía: no asigna una canción y deja que la web muestre el aviso.
  if v_track_id is null then
    return;
  end if;

  insert into public.login_music_assignments(user_id, assignment_key, track_id, cycle_no)
  values (v_user_id, p_assignment_key, v_track_id, v_cycle_no);

  return query
    select t.id, t.title, t.artist, t.storage_path, v_cycle_no
    from public.music_tracks t
    where t.id = v_track_id;
end;
$$;

-- 3. Integrantes pueden ver metadatos de canciones activas; el archivo privado
-- solo se podrá firmar para la canción asignada a la sesión o para días habilitados.
drop policy if exists "music tracks admin or assigned read" on public.music_tracks;
drop policy if exists "music tracks member read active" on public.music_tracks;
create policy "music tracks member read active"
  on public.music_tracks
  for select to authenticated
  using (public.is_project_admin() or (public.is_project_member() and active = true));

-- 4. Autorizar la lectura del archivo de audio asignado a la sesión del usuario.
-- Se conserva el acceso ya existente a fotos, contenido publicado y canciones de días abiertos.
drop policy if exists "project media authenticated read" on storage.objects;
create policy "project media authenticated read"
  on storage.objects
  for select to authenticated
  using (
    public.is_project_admin()
    or (
      public.is_project_member()
      and bucket_id = 'advent-media'
      and (
        exists (select 1 from public.shared_memories m where m.media_path = storage.objects.name)
        or exists (
          select 1 from public.day_content dc
          where dc.media_path = storage.objects.name and public.is_day_unlocked(dc.day_id)
        )
        or exists (
          select 1
          from public.music_tracks t
          join public.day_music_assignments a on a.track_id = t.id
          where t.cover_path = storage.objects.name and public.is_day_unlocked(a.day_id)
        )
      )
    )
    or (
      public.is_project_member()
      and bucket_id = 'advent-audio'
      and (
        exists (
          select 1
          from public.music_tracks t
          join public.day_music_assignments a on a.track_id = t.id
          where t.storage_path = storage.objects.name and public.is_day_unlocked(a.day_id)
        )
        or exists (
          select 1
          from public.login_music_assignments a
          join public.music_tracks t on t.id = a.track_id
          where a.user_id = auth.uid() and t.storage_path = storage.objects.name
        )
        -- Permite avanzar por la biblioteca musical activa desde el reproductor.
        -- El bucket sigue siendo privado y solo acceden integrantes autenticados.
        or exists (
          select 1
          from public.music_tracks t
          where t.storage_path = storage.objects.name and t.active = true
        )
        or exists (
          select 1 from public.day_content dc
          where dc.media_path = storage.objects.name
            and dc.content_type = 'audio'
            and public.is_day_unlocked(dc.day_id)
        )
      )
    )
  );

-- 5. Permisos mínimos: el navegador ejecuta la función y lee solo su asignación.
grant select on public.login_music_assignments to authenticated;
revoke all on function public.assign_login_track(uuid) from public;
grant execute on function public.assign_login_track(uuid) to authenticated;

-- FIN DE LA MIGRACIÓN
