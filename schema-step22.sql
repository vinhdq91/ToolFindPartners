-- Step 22: leave requests ("Xin nghỉ"). Staff ask for leave by SHIFT (morning / afternoon / night) on a day;
-- the manager approves or rejects with the manager code.
-- Run in the NEW Supabase project (the one in .env.local), SQL Editor. Safe to run more than once.

create table if not exists leave_requests (
  id           bigint generated always as identity primary key,
  staff        text not null,                 -- staff name (from Settings)
  day          date not null,                 -- Vietnam date of the leave
  shifts       text[] not null check (array_length(shifts, 1) >= 1 and shifts <@ array['morning', 'afternoon', 'night']),
  reason       text,
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  manager_note text,
  created_at   timestamptz not null default now(),
  decided_at   timestamptz
);
create index if not exists leave_requests_day on leave_requests (day);

-- Only the server (secret key) reads and writes this table
alter table leave_requests enable row level security;
