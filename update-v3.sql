-- Team Learning Lab v3: surprise mode. Run once in Supabase -> SQL Editor. Safe to run twice.
alter table sessions add column if not exists scare boolean not null default false;
alter table sessions add column if not exists scare_plan timestamptz;
alter table sessions add column if not exists scare_at timestamptz;
