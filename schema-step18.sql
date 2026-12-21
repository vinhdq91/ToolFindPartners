-- Step 18: Store page (/store). Each item = a note and/or some files.
-- Run in the NEW Supabase project (the one in .env.local), SQL Editor. Safe to run more than once.

create table if not exists store_items (
  id         bigint generated always as identity primary key,
  note       text,                                -- can be empty when the item is only files
  files      jsonb not null default '[]'::jsonb,  -- [{ name, path, size, type }]
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists store_items_created on store_items (created_at desc);
-- Only the server (secret key) reads this table; the browser never talks to it directly
alter table store_items enable row level security;

-- Private bucket for the files: not public, files open only through a short-lived link
-- made by the server after the manager code. 50 MB per file (the Supabase Free plan limit).
insert into storage.buckets (id, name, public, file_size_limit)
values ('store-files', 'store-files', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;
