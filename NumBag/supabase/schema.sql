-- NumBag Outbound & Incoming — Supabase Realtime Schema
-- Jalankan script ini di Supabase Dashboard -> SQL Editor

-- 1. Tabel Master Hub
create table if not exists public.numbag_hubs (
  id text primary key,
  code text not null unique,
  label text not null,
  sort_order integer not null default 1,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_numbag_hubs_sort_order
  on public.numbag_hubs (sort_order asc);

-- 2. Tabel Outbound Bagging
create table if not exists public.numbag_outbound_items (
  id text primary key,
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

create index if not exists idx_numbag_outbound_scanned_at
  on public.numbag_outbound_items (scanned_at desc);

create index if not exists idx_numbag_outbound_hub_code
  on public.numbag_outbound_items (hub_code);

create index if not exists idx_numbag_outbound_bag_number
  on public.numbag_outbound_items (bag_number);

-- 3. Tabel Incoming Scan (Tanpa Hub)
create table if not exists public.numbag_incoming_items (
  id text primary key,
  code text not null,
  batch_label text not null default '',
  sort_order integer not null default 1,
  note text not null default '',
  scanned_at timestamptz not null default now(),
  source text not null default 'camera' check (source in ('camera', 'manual'))
);

create index if not exists idx_numbag_incoming_scanned_at
  on public.numbag_incoming_items (scanned_at desc);

create index if not exists idx_numbag_incoming_code
  on public.numbag_incoming_items (code);

-- 4. Replica Identity FULL agar event DELETE Realtime membawa ID baris
alter table public.numbag_hubs replica identity full;
alter table public.numbag_outbound_items replica identity full;
alter table public.numbag_incoming_items replica identity full;

-- 5. Row Level Security (akses anon/authenticated untuk sinkronisasi multi-perangkat)
alter table public.numbag_hubs enable row level security;
alter table public.numbag_outbound_items enable row level security;
alter table public.numbag_incoming_items enable row level security;

drop policy if exists "numbag_hubs_public_rw" on public.numbag_hubs;
create policy "numbag_hubs_public_rw"
  on public.numbag_hubs
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "numbag_outbound_public_rw" on public.numbag_outbound_items;
create policy "numbag_outbound_public_rw"
  on public.numbag_outbound_items
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "numbag_incoming_public_rw" on public.numbag_incoming_items;
create policy "numbag_incoming_public_rw"
  on public.numbag_incoming_items
  for all
  to anon, authenticated
  using (true)
  with check (true);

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
