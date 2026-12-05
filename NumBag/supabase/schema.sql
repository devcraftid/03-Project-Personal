-- NumBag Outbound & Incoming — Admin (Supabase Auth Email) + User (Username & Token)
-- Jalankan script ini di Supabase Dashboard -> SQL Editor

create extension if not exists pgcrypto with schema extensions;

-- 1. Tabel User Operator (Login pakai Username + Token sebagai Password)
create table if not exists public.numbag_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  display_name text not null default '',
  login_token text not null default '',
  password_hash text not null default '',
  role text not null default 'user' check (role in ('admin', 'user')),
  is_active boolean not null default true,
  expires_at timestamptz,
  created_by uuid,
  created_by_token text,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

alter table public.numbag_users add column if not exists login_token text not null default '';
alter table public.numbag_users add column if not exists expires_at timestamptz;
alter table public.numbag_users add column if not exists created_by uuid;
alter table public.numbag_users alter column password_hash set default '';

create unique index if not exists idx_numbag_users_username_lower
  on public.numbag_users (lower(username));

-- 2. Tabel Sesi Login Operator (Token Login)
create table if not exists public.numbag_sessions (
  token text primary key,
  user_id uuid not null references public.numbag_users(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now()
);

create index if not exists idx_numbag_sessions_user_id
  on public.numbag_sessions (user_id);

-- 3. Tabel Master Hub (terpisah per user_id: auth.uid() untuk Admin atau numbag_users.id untuk Operator)
create table if not exists public.numbag_hubs (
  id text primary key,
  user_id uuid not null,
  code text not null,
  label text not null,
  sort_order integer not null default 1,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.numbag_hubs drop constraint if exists numbag_hubs_user_id_fkey;
alter table public.numbag_hubs drop constraint if exists numbag_hubs_code_key;
create unique index if not exists idx_numbag_hubs_user_code
  on public.numbag_hubs (user_id, code);
create index if not exists idx_numbag_hubs_user_sort
  on public.numbag_hubs (user_id, sort_order asc);

-- 4. Tabel Outbound Bagging (terpisah per user_id)
create table if not exists public.numbag_outbound_items (
  id text primary key,
  user_id uuid not null,
  bag_number text not null,
  hub_code text not null,
  detected_hub_code text,
  match_status text not null check (match_status in ('match', 'mismatch')),
  batch_label text not null default '',
  sort_order integer not null default 1,
  note text not null default '',
  scanned_at timestamptz not null default now(),
  source text not null default 'camera' check (source in ('camera', 'manual'))
);

alter table public.numbag_outbound_items drop constraint if exists numbag_outbound_items_user_id_fkey;
create index if not exists idx_numbag_outbound_user_scanned
  on public.numbag_outbound_items (user_id, scanned_at desc);
create index if not exists idx_numbag_outbound_user_hub
  on public.numbag_outbound_items (user_id, hub_code);
create index if not exists idx_numbag_outbound_user_bag
  on public.numbag_outbound_items (user_id, bag_number);

-- 5. Tabel Incoming Scan (Tanpa Hub, terpisah per user_id)
create table if not exists public.numbag_incoming_items (
  id text primary key,
  user_id uuid not null,
  code text not null,
  batch_label text not null default '',
  sort_order integer not null default 1,
  note text not null default '',
  scanned_at timestamptz not null default now(),
  source text not null default 'camera' check (source in ('camera', 'manual'))
);

alter table public.numbag_incoming_items drop constraint if exists numbag_incoming_items_user_id_fkey;
create index if not exists idx_numbag_incoming_user_scanned
  on public.numbag_incoming_items (user_id, scanned_at desc);
create index if not exists idx_numbag_incoming_user_code
  on public.numbag_incoming_items (user_id, code);

-- 6. Kunci akses langsung tabel user & sesi (hanya lewat RPC SECURITY DEFINER)
alter table public.numbag_users enable row level security;
alter table public.numbag_sessions enable row level security;

-- 7. Helper cek Admin (terdaftar di Supabase Auth) & User aktif (Admin JWT atau Sesi Token)
create or replace function public.numbag_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select auth.uid() is not null;
$$;

create or replace function public.numbag_session_user_id()
returns uuid
language sql
stable
security definer
set search_path = public, extensions
as $$
  select coalesce(
    auth.uid(),
    (
      select s.user_id
      from public.numbag_sessions s
      join public.numbag_users u on u.id = s.user_id
      where s.token = nullif(current_setting('request.headers', true)::json->>'x-numbag-session', '')
        and s.expires_at > now()
        and u.is_active = true
        and (u.expires_at is null or u.expires_at > now())
      limit 1
    )
  );
$$;

-- 8. Policy tabel data scan (Realtime aktif + tulis tervalidasi sesi user/admin)
alter table public.numbag_hubs enable row level security;
alter table public.numbag_outbound_items enable row level security;
alter table public.numbag_incoming_items enable row level security;

drop policy if exists "numbag_hubs_public_rw" on public.numbag_hubs;
drop policy if exists "numbag_hubs_user_isolation" on public.numbag_hubs;
drop policy if exists "numbag_hubs_select" on public.numbag_hubs;
drop policy if exists "numbag_hubs_insert" on public.numbag_hubs;
drop policy if exists "numbag_hubs_update" on public.numbag_hubs;
drop policy if exists "numbag_hubs_delete" on public.numbag_hubs;

create policy "numbag_hubs_select" on public.numbag_hubs
  for select to anon, authenticated using (true);
create policy "numbag_hubs_insert" on public.numbag_hubs
  for insert to anon, authenticated with check (public.numbag_session_user_id() = user_id);
create policy "numbag_hubs_update" on public.numbag_hubs
  for update to anon, authenticated
  using (public.numbag_session_user_id() = user_id)
  with check (public.numbag_session_user_id() = user_id);
create policy "numbag_hubs_delete" on public.numbag_hubs
  for delete to anon, authenticated using (public.numbag_session_user_id() = user_id);

drop policy if exists "numbag_outbound_public_rw" on public.numbag_outbound_items;
drop policy if exists "numbag_outbound_user_isolation" on public.numbag_outbound_items;
drop policy if exists "numbag_outbound_select" on public.numbag_outbound_items;
drop policy if exists "numbag_outbound_insert" on public.numbag_outbound_items;
drop policy if exists "numbag_outbound_update" on public.numbag_outbound_items;
drop policy if exists "numbag_outbound_delete" on public.numbag_outbound_items;

create policy "numbag_outbound_select" on public.numbag_outbound_items
  for select to anon, authenticated using (true);
create policy "numbag_outbound_insert" on public.numbag_outbound_items
  for insert to anon, authenticated with check (public.numbag_session_user_id() = user_id);
create policy "numbag_outbound_update" on public.numbag_outbound_items
  for update to anon, authenticated
  using (public.numbag_session_user_id() = user_id)
  with check (public.numbag_session_user_id() = user_id);
create policy "numbag_outbound_delete" on public.numbag_outbound_items
  for delete to anon, authenticated using (public.numbag_session_user_id() = user_id);

drop policy if exists "numbag_incoming_public_rw" on public.numbag_incoming_items;
drop policy if exists "numbag_incoming_user_isolation" on public.numbag_incoming_items;
drop policy if exists "numbag_incoming_select" on public.numbag_incoming_items;
drop policy if exists "numbag_incoming_insert" on public.numbag_incoming_items;
drop policy if exists "numbag_incoming_update" on public.numbag_incoming_items;
drop policy if exists "numbag_incoming_delete" on public.numbag_incoming_items;

create policy "numbag_incoming_select" on public.numbag_incoming_items
  for select to anon, authenticated using (true);
create policy "numbag_incoming_insert" on public.numbag_incoming_items
  for insert to anon, authenticated with check (public.numbag_session_user_id() = user_id);
create policy "numbag_incoming_update" on public.numbag_incoming_items
  for update to anon, authenticated
  using (public.numbag_session_user_id() = user_id)
  with check (public.numbag_session_user_id() = user_id);
create policy "numbag_incoming_delete" on public.numbag_incoming_items
  for delete to anon, authenticated using (public.numbag_session_user_id() = user_id);

-- 9. Replica Identity & Realtime Publication
alter table public.numbag_hubs replica identity full;
alter table public.numbag_outbound_items replica identity full;
alter table public.numbag_incoming_items replica identity full;
alter table public.numbag_users replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'numbag_hubs'
  ) then
    alter publication supabase_realtime add table public.numbag_hubs;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'numbag_outbound_items'
  ) then
    alter publication supabase_realtime add table public.numbag_outbound_items;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'numbag_incoming_items'
  ) then
    alter publication supabase_realtime add table public.numbag_incoming_items;
  end if;
end $$;

-- 10. RPC Login User Pakai Token (Token = Password User)
create or replace function public.numbag_token_login(
  p_username text,
  p_token text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_username text := lower(trim(coalesce(p_username, '')));
  v_token text := trim(coalesce(p_token, ''));
  v_user public.numbag_users%rowtype;
  v_session text;
begin
  if v_username = '' or v_token = '' then
    raise exception 'User dan Token wajib diisi.';
  end if;

  select * into v_user
  from public.numbag_users
  where lower(username) = v_username
    and role = 'user'
  limit 1;

  if v_user.id is null then
    raise exception 'User atau Token salah.';
  end if;

  if not v_user.is_active then
    raise exception 'Akun ini sedang dinonaktifkan oleh Admin.';
  end if;

  if v_user.expires_at is not null and v_user.expires_at < now() then
    raise exception 'Masa berlaku token untuk user ini sudah habis.';
  end if;

  if v_user.login_token = '' or v_user.login_token <> v_token then
    raise exception 'User atau Token salah.';
  end if;

  update public.numbag_users set last_login_at = now() where id = v_user.id;

  v_session := encode(gen_random_bytes(32), 'hex');
  insert into public.numbag_sessions (token, user_id) values (v_session, v_user.id);

  return jsonb_build_object(
    'session_token', v_session,
    'user', jsonb_build_object(
      'id', v_user.id,
      'username', v_user.username,
      'display_name', v_user.display_name,
      'role', 'user'
    )
  );
end;
$$;

create or replace function public.numbag_validate_session(p_session_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.numbag_users%rowtype;
begin
  select u.* into v_user
  from public.numbag_sessions s
  join public.numbag_users u on u.id = s.user_id
  where s.token = coalesce(p_session_token, '')
    and s.expires_at > now()
    and u.is_active = true
    and (u.expires_at is null or u.expires_at > now())
  limit 1;

  if v_user.id is null then
    return null;
  end if;

  return jsonb_build_object(
    'id', v_user.id,
    'username', v_user.username,
    'display_name', v_user.display_name,
    'role', 'user'
  );
end;
$$;

create or replace function public.numbag_logout(p_session_token text)
returns void
language sql
security definer
set search_path = public, extensions
as $$
  delete from public.numbag_sessions where token = coalesce(p_session_token, '');
$$;

-- 11. RPC Admin Monitoring & Token Login User (Wajib login Supabase Auth)
create or replace function public.numbag_require_supabase_admin()
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if auth.uid() is null then
    raise exception 'Akses ditolak: silakan masuk sebagai Admin (Email Supabase).';
  end if;
  return auth.uid();
end;
$$;

create or replace function public.numbag_admin_get_overview()
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_users jsonb;
  v_recent_outbound jsonb;
  v_recent_incoming jsonb;
begin
  perform public.numbag_require_supabase_admin();

  select coalesce(jsonb_agg(row_to_json(t) order by t.created_at desc), '[]'::jsonb)
  into v_users
  from (
    select
      u.id,
      u.username,
      u.display_name,
      u.login_token,
      u.is_active,
      u.expires_at,
      u.created_at,
      u.last_login_at,
      coalesce(o.total_outbound, 0) as outbound_count,
      coalesce(o.mismatch_outbound, 0) as outbound_mismatch_count,
      coalesce(i.total_incoming, 0) as incoming_count,
      coalesce(h.total_hubs, 0) as hub_count
    from public.numbag_users u
    left join (
      select
        user_id,
        count(*)::int as total_outbound,
        count(*) filter (where match_status = 'mismatch')::int as mismatch_outbound
      from public.numbag_outbound_items
      group by user_id
    ) o on o.user_id = u.id
    left join (
      select user_id, count(*)::int as total_incoming
      from public.numbag_incoming_items
      group by user_id
    ) i on i.user_id = u.id
    left join (
      select user_id, count(*)::int as total_hubs
      from public.numbag_hubs
      group by user_id
    ) h on h.user_id = u.id
    where u.role = 'user'
  ) t;

  select coalesce(jsonb_agg(row_to_json(ro)), '[]'::jsonb)
  into v_recent_outbound
  from (
    select
      o.id,
      o.user_id,
      coalesce(u.username, 'admin') as username,
      coalesce(u.display_name, 'Admin') as display_name,
      o.bag_number,
      o.hub_code,
      o.detected_hub_code,
      o.match_status,
      o.batch_label,
      o.note,
      o.scanned_at,
      o.source
    from public.numbag_outbound_items o
    left join public.numbag_users u on u.id = o.user_id
    order by o.scanned_at desc
    limit 60
  ) ro;

  select coalesce(jsonb_agg(row_to_json(ri)), '[]'::jsonb)
  into v_recent_incoming
  from (
    select
      i.id,
      i.user_id,
      coalesce(u.username, 'admin') as username,
      coalesce(u.display_name, 'Admin') as display_name,
      i.code,
      i.batch_label,
      i.note,
      i.scanned_at,
      i.source
    from public.numbag_incoming_items i
    left join public.numbag_users u on u.id = i.user_id
    order by i.scanned_at desc
    limit 60
  ) ri;

  return jsonb_build_object(
    'users', v_users,
    'recent_outbound', v_recent_outbound,
    'recent_incoming', v_recent_incoming
  );
end;
$$;

create or replace function public.numbag_admin_create_user_token(
  p_username text,
  p_token text default '',
  p_display_name text default '',
  p_expires_hours integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_admin_id uuid;
  v_username text := lower(trim(coalesce(p_username, '')));
  v_token text := trim(coalesce(p_token, ''));
  v_display text := trim(coalesce(p_display_name, ''));
  v_expires timestamptz := case when coalesce(p_expires_hours, 0) > 0 then now() + make_interval(hours => p_expires_hours) else null end;
  v_user public.numbag_users%rowtype;
begin
  v_admin_id := public.numbag_require_supabase_admin();

  if length(v_username) < 2 then
    raise exception 'Username minimal 2 karakter.';
  end if;

  if v_username !~ '^[a-z0-9._-]+$' then
    raise exception 'Username hanya boleh huruf, angka, titik, garis bawah, atau strip.';
  end if;

  if exists(select 1 from public.numbag_users where lower(username) = v_username) then
    raise exception 'User "%" sudah terdaftar.', v_username;
  end if;

  if v_token = '' then
    v_token := 'NBG-' || upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 6));
  end if;

  if v_display = '' then
    v_display := v_username;
  end if;

  insert into public.numbag_users (
    username, display_name, login_token, password_hash, role, expires_at, created_by
  )
  values (
    v_username, v_display, v_token, '', 'user', v_expires, v_admin_id
  )
  returning * into v_user;

  return jsonb_build_object(
    'id', v_user.id,
    'username', v_user.username,
    'display_name', v_user.display_name,
    'login_token', v_user.login_token,
    'is_active', v_user.is_active,
    'expires_at', v_user.expires_at,
    'created_at', v_user.created_at
  );
end;
$$;

create or replace function public.numbag_admin_update_user_token(
  p_target_user_id uuid,
  p_new_token text default ''
)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_token text := trim(coalesce(p_new_token, ''));
begin
  perform public.numbag_require_supabase_admin();
  if v_token = '' then
    v_token := 'NBG-' || upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 6));
  end if;

  update public.numbag_users
  set login_token = v_token
  where id = p_target_user_id and role = 'user';

  -- Putus sesi lama agar user memakai token baru pada login berikutnya
  delete from public.numbag_sessions where user_id = p_target_user_id;
  return v_token;
end;
$$;

create or replace function public.numbag_admin_set_user_active(
  p_target_user_id uuid,
  p_is_active boolean
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.numbag_require_supabase_admin();
  update public.numbag_users set is_active = p_is_active where id = p_target_user_id and role = 'user';
  if not p_is_active then
    delete from public.numbag_sessions where user_id = p_target_user_id;
  end if;
end;
$$;

create or replace function public.numbag_admin_delete_user(
  p_target_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.numbag_require_supabase_admin();
  delete from public.numbag_users where id = p_target_user_id and role = 'user';
  delete from public.numbag_hubs where user_id = p_target_user_id;
  delete from public.numbag_outbound_items where user_id = p_target_user_id;
  delete from public.numbag_incoming_items where user_id = p_target_user_id;
end;
$$;

create or replace function public.numbag_admin_get_user_items(
  p_target_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_outbound jsonb;
  v_incoming jsonb;
begin
  perform public.numbag_require_supabase_admin();

  select coalesce(jsonb_agg(row_to_json(o)), '[]'::jsonb)
  into v_outbound
  from (
    select id, bag_number, hub_code, detected_hub_code, match_status, batch_label, sort_order, note, scanned_at, source
    from public.numbag_outbound_items
    where user_id = p_target_user_id
    order by scanned_at desc
    limit 500
  ) o;

  select coalesce(jsonb_agg(row_to_json(i)), '[]'::jsonb)
  into v_incoming
  from (
    select id, code, batch_label, sort_order, note, scanned_at, source
    from public.numbag_incoming_items
    where user_id = p_target_user_id
    order by scanned_at desc
    limit 500
  ) i;

  return jsonb_build_object(
    'outbound', v_outbound,
    'incoming', v_incoming
  );
end;
$$;

grant execute on function public.numbag_token_login(text, text) to anon, authenticated;
grant execute on function public.numbag_validate_session(text) to anon, authenticated;
grant execute on function public.numbag_logout(text) to anon, authenticated;
grant execute on function public.numbag_admin_get_overview() to authenticated;
grant execute on function public.numbag_admin_create_user_token(text, text, text, integer) to authenticated;
grant execute on function public.numbag_admin_update_user_token(uuid, text) to authenticated;
grant execute on function public.numbag_admin_set_user_active(uuid, boolean) to authenticated;
grant execute on function public.numbag_admin_delete_user(uuid) to authenticated;
grant execute on function public.numbag_admin_get_user_items(uuid) to authenticated;
