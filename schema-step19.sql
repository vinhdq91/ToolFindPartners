-- Step 19: Weekly schedule page (/schedule). One image per week, uploaded by the manager.
-- Run in the NEW Supabase project (the one in .env.local), SQL Editor. Safe to run more than once.

create table if not exists week_schedules (
  id         bigint generated always as identity primary key,
  week_start date not null unique,   -- the Monday of the week
  image_path text not null,          -- file in the "schedule-images" bucket
  note       text,                   -- optional short note from the manager
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Only the server (secret key) reads this table
alter table week_schedules enable row level security;

-- Public bucket for the schedule images (everyone in the app can see the schedule). 20 MB per image.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('schedule-images', 'schedule-images', true, 20971520, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do update set public = true, file_size_limit = 20971520,
  allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
