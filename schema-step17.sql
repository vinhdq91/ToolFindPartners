-- Step 17: sign-ups from the "Event sign-up form" section of landing pages.
-- Run in the NEW Supabase project (the one in .env.local), SQL Editor. Safe to run more than once.

create table if not exists landing_signups (
  id         bigint generated always as identity primary key,
  page_id    bigint not null references landing_pages(id) on delete cascade,
  block_id   text,                 -- which sign-up section of the page
  event      text,                 -- the event name at the time of signing up
  name       text not null,
  phone      text not null,
  email      text,
  people     int,
  note       text,
  created_at timestamptz not null default now()
);
create index if not exists landing_signups_page on landing_signups (page_id, created_at desc);
alter table landing_signups enable row level security;
