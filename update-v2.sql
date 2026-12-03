-- Team Learning Lab v2 update. Run once in Supabase -> SQL Editor -> New query -> Run.
-- Safe to run more than once. Adds game modes, points, power-ups, bots, and the lab library.

alter table sessions add column if not exists mode text not null default 'teams';
alter table sessions add column if not exists team_count int not null default 0;
alter table sessions add column if not exists powerups boolean not null default true;
alter table sessions add column if not exists lab jsonb;

alter table teams add column if not exists frozen_until timestamptz;
alter table teams add column if not exists shield boolean not null default false;
alter table teams add column if not exists rewinds int not null default 0;
alter table teams add column if not exists last_attack jsonb;

alter table players add column if not exists score int not null default 0;
alter table players add column if not exists streak int not null default 0;
alter table players add column if not exists powerups jsonb not null default '[]'::jsonb;
alter table players add column if not exists qstate jsonb not null default '{}'::jsonb;
alter table players add column if not exists double_left int not null default 0;
alter table players add column if not exists rewinds_applied int not null default 0;
alter table players add column if not exists is_bot boolean not null default false;

create table if not exists labs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);
alter table labs enable row level security;
drop policy if exists "lab all" on labs;
create policy "lab all" on labs for all to anon, authenticated using (true) with check (true);
