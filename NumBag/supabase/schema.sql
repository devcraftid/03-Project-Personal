-- NumBag Outbound & Incoming — Supabase Realtime Multi-User Schema
-- Jalankan script ini di Supabase Dashboard -> SQL Editor

-- 1. Tabel Master Hub (terpisah per user_id)
create table if not exists public.numbag_hubs (
  id text primary key,
  user_id uuid default auth.uid() references auth.users(id) on delete cascade,
  code text not null,
  label text not null,
  sort_order integer not null default 1,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.numbag_hubs
  add column if not exists user_id uuid default auth.uid() references auth.users(id) on delete cascade;

-- Bersihkan hub default lama (tanpa user_id) agar tidak bentrok constraint
delete from public.numbag_hubs where user_id is null;

-- Ganti constraint unique(code) lama menjadi unique(user_id, code)
alter table public.numbag_hubs drop constraint if exists numbag_hubs_code_key;
create unique index if not exists idx_numbag_hubs_user_code
  on public.numbag_hubs (user_id, code);

create index if not exists idx_numbag_hubs_user_sort
  on public.numbag_hubs (user_id, sort_order asc);

-- 2. Tabel Outbound Bagging (terpisah per user_id)
create table if not exists public.numbag_outbound_items (
  id text primary key,
  user_id uuid default auth.uid() references auth.users(id) on delete cascade,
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

alter table public.numbag_outbound_items
  add column if not exists user_id uuid default auth.uid() references auth.users(id) on delete cascade;

create index if not exists idx_numbag_outbound_user_scanned
  on public.numbag_outbound_items (user_id, scanned_at desc);

create index if not exists idx_numbag_outbound_user_hub
  on public.numbag_outbound_items (user_id, hub_code);

create index if not exists idx_numbag_outbound_user_bag
  on public.numbag_outbound_items (user_id, bag_number);

-- 3. Tabel Incoming Scan (Tanpa Hub, terpisah per user_id)
create table if not exists public.numbag_incoming_items (
  id text primary key,
  user_id uuid default auth.uid() references auth.users(id) on delete cascade,
  code text not null,
  batch_label text not null default '',
  sort_order integer not null default 1,
  note text not null default '',
  scanned_at timestamptz not null default now(),
  source text not null default 'camera' check (source in ('camera', 'manual'))
);

alter table public.numbag_incoming_items
  add column if not exists user_id uuid default auth.uid() references auth.users(id) on delete cascade;

create index if not exists idx_numbag_incoming_user_scanned
  on public.numbag_incoming_items (user_id, scanned_at desc);

create index if not exists idx_numbag_incoming_user_code
  on public.numbag_incoming_items (user_id, code);

-- 4. Replica Identity FULL agar event DELETE Realtime membawa ID baris
alter table public.numbag_hubs replica identity full;
alter table public.numbag_outbound_items replica identity full;
alter table public.numbag_incoming_items replica identity full;

-- 5. Row Level Security ketat: tiap akun user hanya melihat & mengubah datanya sendiri
alter table public.numbag_hubs enable row level security;
alter table public.numbag_outbound_items enable row level security;
alter table public.numbag_incoming_items enable row level security;

drop policy if exists "numbag_hubs_public_rw" on public.numbag_hubs;
drop policy if exists "numbag_hubs_user_isolation" on public.numbag_hubs;
create policy "numbag_hubs_user_isolation"
  on public.numbag_hubs
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "numbag_outbound_public_rw" on public.numbag_outbound_items;
drop policy if exists "numbag_outbound_user_isolation" on public.numbag_outbound_items;
create policy "numbag_outbound_user_isolation"
  on public.numbag_outbound_items
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "numbag_incoming_public_rw" on public.numbag_incoming_items;
drop policy if exists "numbag_incoming_user_isolation" on public.numbag_incoming_items;
create policy "numbag_incoming_user_isolation"
  on public.numbag_incoming_items
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 6. Aktifkan Supabase Realtime Publication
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
