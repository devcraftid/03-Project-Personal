-- NumBag Outbound & Incoming — Username/Password + Token + Admin Monitoring Schema
-- Jalankan script ini di Supabase Dashboard -> SQL Editor

create extension if not exists pgcrypto with schema extensions;

-- 1. Tabel Akun User (Login pakai username + password, tanpa email)
create table if not exists public.numbag_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  display_name text not null default '',
  password_hash text not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  is_active boolean not null default true,
  created_by_token text,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create unique index if not exists idx_numbag_users_username_lower
  on public.numbag_users (lower(username));

-- 2. Tabel Token Login / Registrasi User (Dibuat dari halaman Admin)
create table if not exists public.numbag_tokens (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  label text not null default '',
  role text not null default 'user' check (role in ('admin', 'user')),
  assigned_username text,
  max_uses integer not null default 1,
  used_count integer not null default 0,
  is_active boolean not null default true,
  expires_at timestamptz,
  created_by uuid references public.numbag_users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. Tabel Sesi Login Aktif
create table if not exists public.numbag_sessions (
  token text primary key,
  user_id uuid not null references public.numbag_users(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now()
);

create index if not exists idx_numbag_sessions_user_id
  on public.numbag_sessions (user_id);

-- 4. Tabel Master Hub (terpisah per user_id)
create table if not exists public.numbag_hubs (
  id text primary key,
  user_id uuid references public.numbag_users(id) on delete cascade,
  code text not null,
  label text not null,
  sort_order integer not null default 1,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.numbag_hubs drop constraint if exists numbag_hubs_user_id_fkey;
alter table public.numbag_hubs drop constraint if exists numbag_hubs_code_key;
alter table public.numbag_hubs
  add column if not exists user_id uuid;
delete from public.numbag_hubs
  where user_id is null
     or not exists (select 1 from public.numbag_users u where u.id = numbag_hubs.user_id);
alter table public.numbag_hubs
  add constraint numbag_hubs_user_id_fkey
  foreign key (user_id) references public.numbag_users(id) on delete cascade;

create unique index if not exists idx_numbag_hubs_user_code
  on public.numbag_hubs (user_id, code);

create index if not exists idx_numbag_hubs_user_sort
  on public.numbag_hubs (user_id, sort_order asc);

-- 5. Tabel Outbound Bagging (terpisah per user_id)
create table if not exists public.numbag_outbound_items (
  id text primary key,
  user_id uuid references public.numbag_users(id) on delete cascade,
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
alter table public.numbag_outbound_items
  add column if not exists user_id uuid;
delete from public.numbag_outbound_items
  where user_id is null
     or not exists (select 1 from public.numbag_users u where u.id = numbag_outbound_items.user_id);
alter table public.numbag_outbound_items
  add constraint numbag_outbound_items_user_id_fkey
  foreign key (user_id) references public.numbag_users(id) on delete cascade;

create index if not exists idx_numbag_outbound_user_scanned
  on public.numbag_outbound_items (user_id, scanned_at desc);

create index if not exists idx_numbag_outbound_user_hub
  on public.numbag_outbound_items (user_id, hub_code);

create index if not exists idx_numbag_outbound_user_bag
  on public.numbag_outbound_items (user_id, bag_number);

-- 6. Tabel Incoming Scan (Tanpa Hub, terpisah per user_id)
create table if not exists public.numbag_incoming_items (
  id text primary key,
  user_id uuid references public.numbag_users(id) on delete cascade,
  code text not null,
  batch_label text not null default '',
  sort_order integer not null default 1,
  note text not null default '',
  scanned_at timestamptz not null default now(),
  source text not null default 'camera' check (source in ('camera', 'manual'))
);

alter table public.numbag_incoming_items drop constraint if exists numbag_incoming_items_user_id_fkey;
alter table public.numbag_incoming_items
  add column if not exists user_id uuid;
delete from public.numbag_incoming_items
  where user_id is null
     or not exists (select 1 from public.numbag_users u where u.id = numbag_incoming_items.user_id);
alter table public.numbag_incoming_items
  add constraint numbag_incoming_items_user_id_fkey
  foreign key (user_id) references public.numbag_users(id) on delete cascade;

create index if not exists idx_numbag_incoming_user_scanned
  on public.numbag_incoming_items (user_id, scanned_at desc);

create index if not exists idx_numbag_incoming_user_code
  on public.numbag_incoming_items (user_id, code);

-- 7. Kunci akses langsung tabel sensitif (hanya lewat RPC SECURITY DEFINER)
alter table public.numbag_users enable row level security;
alter table public.numbag_tokens enable row level security;
alter table public.numbag_sessions enable row level security;

-- 8. Helper validasi header x-numbag-session untuk operasi tulis PostgREST
create or replace function public.numbag_session_user_id()
returns uuid
language sql
stable
security definer
set search_path = public, extensions
as $$
  select s.user_id
  from public.numbag_sessions s
  join public.numbag_users u on u.id = s.user_id
  where s.token = nullif(current_setting('request.headers', true)::json->>'x-numbag-session', '')
    and s.expires_at > now()
    and u.is_active = true
  limit 1;
$$;

-- 9. Policy tabel data scan (Realtime aktif + tulis tervalidasi sesi user)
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

-- 10. Replica Identity & Realtime Publication
alter table public.numbag_hubs replica identity full;
alter table public.numbag_outbound_items replica identity full;
alter table public.numbag_incoming_items replica identity full;
alter table public.numbag_users replica identity full;
alter table public.numbag_tokens replica identity full;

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

-- 11. RPC Autentikasi (Username + Password + Token) & Admin Monitoring

create or replace function public.numbag_has_any_user()
returns boolean
language sql
security definer
set search_path = public, extensions
as $$
  select exists(select 1 from public.numbag_users);
$$;

create or replace function public.numbag_bootstrap_admin(
  p_username text,
  p_password text,
  p_display_name text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_username text := lower(trim(coalesce(p_username, '')));
  v_display text := trim(coalesce(p_display_name, ''));
  v_user public.numbag_users%rowtype;
  v_token text;
begin
  if exists(select 1 from public.numbag_users) then
    raise exception 'Akun admin sudah dibuat. Silakan login atau daftar menggunakan token.';
  end if;

  if length(v_username) < 2 then
    raise exception 'Username minimal 2 karakter.';
  end if;

  if length(coalesce(p_password, '')) < 1 then
    raise exception 'Password wajib diisi.';
  end if;

  if v_display = '' then
    v_display := v_username;
  end if;

  insert into public.numbag_users (username, display_name, password_hash, role, last_login_at)
  values (v_username, v_display, crypt(p_password, gen_salt('bf')), 'admin', now())
  returning * into v_user;

  v_token := encode(gen_random_bytes(32), 'hex');
  insert into public.numbag_sessions (token, user_id) values (v_token, v_user.id);

  return jsonb_build_object(
    'session_token', v_token,
    'user', jsonb_build_object(
      'id', v_user.id,
      'username', v_user.username,
      'display_name', v_user.display_name,
      'role', v_user.role
    )
  );
end;
$$;

create or replace function public.numbag_login(
  p_username text,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_username text := lower(trim(coalesce(p_username, '')));
  v_user public.numbag_users%rowtype;
  v_token text;
begin
  select * into v_user
  from public.numbag_users
  where lower(username) = v_username
  limit 1;

  if v_user.id is null then
    raise exception 'Username atau password salah.';
  end if;

  if not v_user.is_active then
    raise exception 'Akun ini sedang dinonaktifkan oleh Admin.';
  end if;

  if v_user.password_hash <> crypt(coalesce(p_password, ''), v_user.password_hash) then
    raise exception 'Username atau password salah.';
  end if;

  update public.numbag_users set last_login_at = now() where id = v_user.id;

  v_token := encode(gen_random_bytes(32), 'hex');
  insert into public.numbag_sessions (token, user_id) values (v_token, v_user.id);

  return jsonb_build_object(
    'session_token', v_token,
    'user', jsonb_build_object(
      'id', v_user.id,
      'username', v_user.username,
      'display_name', v_user.display_name,
      'role', v_user.role
    )
  );
end;
$$;

create or replace function public.numbag_register_with_token(
  p_token text,
  p_username text,
  p_password text,
  p_display_name text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_raw_token text := upper(trim(coalesce(p_token, '')));
  v_username text := lower(trim(coalesce(p_username, '')));
  v_display text := trim(coalesce(p_display_name, ''));
  v_tok public.numbag_tokens%rowtype;
  v_user public.numbag_users%rowtype;
  v_session text;
begin
  if v_raw_token = '' then
    raise exception 'Token wajib diisi.';
  end if;

  select * into v_tok
  from public.numbag_tokens
  where upper(token) = v_raw_token
  for update;

  if v_tok.id is null then
    raise exception 'Token tidak ditemukan.';
  end if;

  if not v_tok.is_active then
    raise exception 'Token sudah dinonaktifkan.';
  end if;

  if v_tok.expires_at is not null and v_tok.expires_at < now() then
    raise exception 'Token sudah kedaluwarsa.';
  end if;

  if v_tok.max_uses > 0 and v_tok.used_count >= v_tok.max_uses then
    raise exception 'Batas pemakaian token sudah habis.';
  end if;

  if v_tok.assigned_username is not null and trim(v_tok.assigned_username) <> '' then
    if v_username <> lower(trim(v_tok.assigned_username)) then
      raise exception 'Token ini khusus untuk username: %', lower(trim(v_tok.assigned_username));
    end if;
  end if;

  if length(v_username) < 2 then
    raise exception 'Username minimal 2 karakter.';
  end if;

  if v_username !~ '^[a-z0-9._-]+$' then
    raise exception 'Username hanya boleh huruf, angka, titik, garis bawah, atau strip.';
  end if;

  if length(coalesce(p_password, '')) < 1 then
    raise exception 'Password wajib diisi.';
  end if;

  if exists(select 1 from public.numbag_users where lower(username) = v_username) then
    raise exception 'Username "%" sudah dipakai. Silakan pilih username lain atau login di tab Masuk.', v_username;
  end if;

  if v_display = '' then
    v_display := v_username;
  end if;

  insert into public.numbag_users (
    username, display_name, password_hash, role, created_by_token, last_login_at
  )
  values (
    v_username, v_display, crypt(p_password, gen_salt('bf')), v_tok.role, v_tok.token, now()
  )
  returning * into v_user;

  update public.numbag_tokens
  set used_count = used_count + 1
  where id = v_tok.id;

  v_session := encode(gen_random_bytes(32), 'hex');
  insert into public.numbag_sessions (token, user_id) values (v_session, v_user.id);

  return jsonb_build_object(
    'session_token', v_session,
    'user', jsonb_build_object(
      'id', v_user.id,
      'username', v_user.username,
      'display_name', v_user.display_name,
      'role', v_user.role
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
  limit 1;

  if v_user.id is null then
    return null;
  end if;

  return jsonb_build_object(
    'id', v_user.id,
    'username', v_user.username,
    'display_name', v_user.display_name,
    'role', v_user.role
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

create or replace function public.numbag_require_admin(p_session_token text)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_admin_id uuid;
begin
  select u.id into v_admin_id
  from public.numbag_sessions s
  join public.numbag_users u on u.id = s.user_id
  where s.token = coalesce(p_session_token, '')
    and s.expires_at > now()
    and u.is_active = true
    and u.role = 'admin'
  limit 1;

  if v_admin_id is null then
    raise exception 'Akses ditolak: hanya Admin yang diizinkan.';
  end if;

  return v_admin_id;
end;
$$;

create or replace function public.numbag_admin_get_overview(p_session_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_admin_id uuid;
  v_users jsonb;
  v_tokens jsonb;
  v_recent_outbound jsonb;
  v_recent_incoming jsonb;
begin
  v_admin_id := public.numbag_require_admin(p_session_token);

  select coalesce(jsonb_agg(row_to_json(t) order by t.created_at desc), '[]'::jsonb)
  into v_users
  from (
    select
      u.id,
      u.username,
      u.display_name,
      u.role,
      u.is_active,
      u.created_by_token,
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
  ) t;

  select coalesce(jsonb_agg(row_to_json(tk) order by tk.created_at desc), '[]'::jsonb)
  into v_tokens
  from (
    select
      id,
      token,
      label,
      role,
      assigned_username,
      max_uses,
      used_count,
      is_active,
      expires_at,
      created_at
    from public.numbag_tokens
  ) tk;

  select coalesce(jsonb_agg(row_to_json(ro)), '[]'::jsonb)
  into v_recent_outbound
  from (
    select
      o.id,
      o.user_id,
      u.username,
      u.display_name,
      o.bag_number,
      o.hub_code,
      o.detected_hub_code,
      o.match_status,
      o.batch_label,
      o.note,
      o.scanned_at,
      o.source
    from public.numbag_outbound_items o
    join public.numbag_users u on u.id = o.user_id
    order by o.scanned_at desc
    limit 50
  ) ro;

  select coalesce(jsonb_agg(row_to_json(ri)), '[]'::jsonb)
  into v_recent_incoming
  from (
    select
      i.id,
      i.user_id,
      u.username,
      u.display_name,
      i.code,
      i.batch_label,
      i.note,
      i.scanned_at,
      i.source
    from public.numbag_incoming_items i
    join public.numbag_users u on u.id = i.user_id
    order by i.scanned_at desc
    limit 50
  ) ri;

  return jsonb_build_object(
    'users', v_users,
    'tokens', v_tokens,
    'recent_outbound', v_recent_outbound,
    'recent_incoming', v_recent_incoming
  );
end;
$$;

create or replace function public.numbag_admin_create_token(
  p_session_token text,
  p_label text default '',
  p_role text default 'user',
  p_max_uses integer default 1,
  p_expires_hours integer default 0,
  p_assigned_username text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_admin_id uuid;
  v_role text := case when p_role = 'admin' then 'admin' else 'user' end;
  v_assigned text := nullif(lower(trim(coalesce(p_assigned_username, ''))), '');
  v_expires timestamptz := case when coalesce(p_expires_hours, 0) > 0 then now() + make_interval(hours => p_expires_hours) else null end;
  v_code text;
  v_row public.numbag_tokens%rowtype;
begin
  v_admin_id := public.numbag_require_admin(p_session_token);

  v_code := 'NBG-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 4)) || '-' ||
            upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 4));

  insert into public.numbag_tokens (
    token, label, role, assigned_username, max_uses, expires_at, created_by
  )
  values (
    v_code,
    trim(coalesce(p_label, '')),
    v_role,
    v_assigned,
    greatest(0, coalesce(p_max_uses, 1)),
    v_expires,
    v_admin_id
  )
  returning * into v_row;

  return to_jsonb(v_row);
end;
$$;

create or replace function public.numbag_admin_toggle_token(
  p_session_token text,
  p_token_id uuid,
  p_is_active boolean
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.numbag_require_admin(p_session_token);
  update public.numbag_tokens set is_active = p_is_active where id = p_token_id;
end;
$$;

create or replace function public.numbag_admin_delete_token(
  p_session_token text,
  p_token_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.numbag_require_admin(p_session_token);
  delete from public.numbag_tokens where id = p_token_id;
end;
$$;

create or replace function public.numbag_admin_create_user(
  p_session_token text,
  p_username text,
  p_password text,
  p_display_name text default '',
  p_role text default 'user'
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_username text := lower(trim(coalesce(p_username, '')));
  v_display text := trim(coalesce(p_display_name, ''));
  v_role text := case when p_role = 'admin' then 'admin' else 'user' end;
  v_user public.numbag_users%rowtype;
begin
  perform public.numbag_require_admin(p_session_token);

  if length(v_username) < 2 then
    raise exception 'Username minimal 2 karakter.';
  end if;

  if v_username !~ '^[a-z0-9._-]+$' then
    raise exception 'Username hanya boleh huruf, angka, titik, garis bawah, atau strip.';
  end if;

  if length(coalesce(p_password, '')) < 1 then
    raise exception 'Password wajib diisi.';
  end if;

  if exists(select 1 from public.numbag_users where lower(username) = v_username) then
    raise exception 'Username "%" sudah ada.', v_username;
  end if;

  if v_display = '' then
    v_display := v_username;
  end if;

  insert into public.numbag_users (username, display_name, password_hash, role)
  values (v_username, v_display, crypt(p_password, gen_salt('bf')), v_role)
  returning * into v_user;

  return jsonb_build_object(
    'id', v_user.id,
    'username', v_user.username,
    'display_name', v_user.display_name,
    'role', v_user.role,
    'is_active', v_user.is_active,
    'created_at', v_user.created_at
  );
end;
$$;

create or replace function public.numbag_admin_set_user_active(
  p_session_token text,
  p_target_user_id uuid,
  p_is_active boolean
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_admin_id uuid;
begin
  v_admin_id := public.numbag_require_admin(p_session_token);
  if p_target_user_id = v_admin_id and not p_is_active then
    raise exception 'Tidak dapat menonaktifkan akun admin yang sedang dipakai.';
  end if;

  update public.numbag_users set is_active = p_is_active where id = p_target_user_id;
  if not p_is_active then
    delete from public.numbag_sessions where user_id = p_target_user_id;
  end if;
end;
$$;

create or replace function public.numbag_admin_reset_password(
  p_session_token text,
  p_target_user_id uuid,
  p_new_password text
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.numbag_require_admin(p_session_token);
  if length(coalesce(p_new_password, '')) < 1 then
    raise exception 'Password baru wajib diisi.';
  end if;
  update public.numbag_users
  set password_hash = crypt(p_new_password, gen_salt('bf'))
  where id = p_target_user_id;
end;
$$;

create or replace function public.numbag_admin_delete_user(
  p_session_token text,
  p_target_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_admin_id uuid;
begin
  v_admin_id := public.numbag_require_admin(p_session_token);
  if p_target_user_id = v_admin_id then
    raise exception 'Tidak dapat menghapus akun yang sedang dipakai.';
  end if;
  delete from public.numbag_users where id = p_target_user_id;
end;
$$;

create or replace function public.numbag_admin_get_user_items(
  p_session_token text,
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
  perform public.numbag_require_admin(p_session_token);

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

-- Izinkan pemanggilan RPC oleh role anon & authenticated
grant execute on function public.numbag_has_any_user() to anon, authenticated;
grant execute on function public.numbag_bootstrap_admin(text, text, text) to anon, authenticated;
grant execute on function public.numbag_login(text, text) to anon, authenticated;
grant execute on function public.numbag_register_with_token(text, text, text, text) to anon, authenticated;
grant execute on function public.numbag_validate_session(text) to anon, authenticated;
grant execute on function public.numbag_logout(text) to anon, authenticated;
grant execute on function public.numbag_admin_get_overview(text) to anon, authenticated;
grant execute on function public.numbag_admin_create_token(text, text, text, integer, integer, text) to anon, authenticated;
grant execute on function public.numbag_admin_toggle_token(text, uuid, boolean) to anon, authenticated;
grant execute on function public.numbag_admin_delete_token(text, uuid) to anon, authenticated;
grant execute on function public.numbag_admin_create_user(text, text, text, text, text) to anon, authenticated;
grant execute on function public.numbag_admin_set_user_active(text, uuid, boolean) to anon, authenticated;
grant execute on function public.numbag_admin_reset_password(text, uuid, text) to anon, authenticated;
grant execute on function public.numbag_admin_delete_user(text, uuid) to anon, authenticated;
grant execute on function public.numbag_admin_get_user_items(text, uuid) to anon, authenticated;
