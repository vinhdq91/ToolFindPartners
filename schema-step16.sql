-- Step 16: Ideas & Feedback page.
-- Run in the NEW Supabase project (the one in .env.local), SQL Editor. Safe to run more than once.

create table if not exists staff_posts (
  id         bigint generated always as identity primary key,
  kind       text not null check (kind in ('idea', 'feedback')),
  body       text not null check (length(body) between 1 and 3000),
  author     text,                       -- a staff name, or null = anonymous
  created_at timestamptz not null default now(),
  -- Feedback is always anonymous: the database refuses a name on feedback
  constraint feedback_has_no_name check (kind = 'idea' or author is null)
);
create index if not exists staff_posts_kind_created on staff_posts (kind, created_at desc);
alter table staff_posts enable row level security;
