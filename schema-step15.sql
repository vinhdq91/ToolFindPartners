-- Step 15: "Require staff name" for tasks.
-- Run in the NEW Supabase project (the one in .env.local), SQL Editor. Safe to run more than once.
-- It also includes step 14 (staff names on done tasks + automatic copy of tasks to a new day),
-- so you only need to run this file.

-- From step 14
alter table task_completions add column if not exists done_by text;
alter table campaign_tasks   add column if not exists done_by text;
create table if not exists task_days (
  day         date primary key,
  copied_from date,           -- null = the manager planned this day; a date = copied automatically from that day
  created_at  timestamptz not null default now()
);
alter table task_days enable row level security;

-- New in step 15: true = staff must choose their name to mark the task done; false = a normal "Mark done" button
alter table task_templates add column if not exists require_name boolean not null default false;
alter table campaign_tasks add column if not exists require_name boolean not null default false;
