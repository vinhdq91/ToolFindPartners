-- schema-step14.sql  (safe to run twice)
-- 1. Who marked a task done (a name from Settings > Staff names)
alter table task_completions add column if not exists done_by text;
alter table campaign_tasks   add column if not exists done_by text;

-- 2. Days whose task plan is already decided.
--    copied_from = the day the tasks were copied from automatically (null = planned by the manager)
create table if not exists task_days (
  day         date primary key,
  copied_from date,
  created_at  timestamptz not null default now()
);

-- Only the server key can read or write (same as the other tables)
alter table task_days enable row level security;
