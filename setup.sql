-- Team Learning Lab: run this once in Supabase -> SQL Editor -> New query -> Run.

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  lab_id text not null,
  status text not null default 'lobby',   -- lobby | running | paused | ended
  created_at timestamptz not null default now()
);

create table if not exists teams (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  name text not null,
  idx int not null default 0,
  section int not null default 0,          -- room the team is on (0-based)
  hint text,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  team_id uuid references teams(id) on delete set null,
  name text not null,
  done_section int not null default -1,    -- highest room this student has cleared
  answers jsonb not null default '{}'::jsonb,
  exit jsonb,
  exit_done boolean not null default false,
  kicked boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists teams_session_idx on teams(session_id);
create index if not exists players_session_idx on players(session_id);

-- Students don't log in, so the site uses the public anon key.
-- These policies let the site read/write game data. Don't store anything private here.
alter table sessions enable row level security;
alter table teams enable row level security;
alter table players enable row level security;

drop policy if exists "lab all" on sessions;
drop policy if exists "lab all" on teams;
drop policy if exists "lab all" on players;
create policy "lab all" on sessions for all to anon, authenticated using (true) with check (true);
create policy "lab all" on teams    for all to anon, authenticated using (true) with check (true);
create policy "lab all" on players  for all to anon, authenticated using (true) with check (true);

-- Turn on live updates for these tables.
do $$
begin
  begin alter publication supabase_realtime add table sessions; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table teams;    exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table players;  exception when duplicate_object then null; end;
end $$;
