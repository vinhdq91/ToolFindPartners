-- Step 20: manager corrections for working hours ("Tính giờ làm").
-- The staff's own check-ins (task_completions) are never changed. A correction here
-- replaces the arrive and/or leave time of one staff member on one day.
-- Run in the NEW Supabase project (the one in .env.local), SQL Editor. Safe to run more than once.

create table if not exists hours_fixes (
  id bigint generated always as identity primary key,
  staff text not null,                -- staff name, exactly as in the check-ins
  day date not null,                  -- Vietnam date
  arrive_min integer check (arrive_min between 0 and 1439), -- minutes after midnight; empty = keep the staff's own time
  leave_min integer check (leave_min between 0 and 1439),
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (staff, day)
);

alter table hours_fixes enable row level security;
-- No policies: only the server (service role key) reads and writes this table.
