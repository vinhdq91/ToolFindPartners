-- Step 23: Day shift / Night shift for the daily tasks.
-- Each task on a day's plan is either "day" or "night". Tasks already planned stay on "day".
-- Run in the Supabase project that .env.local uses (SQL Editor). Safe to run more than once.

alter table task_plan add column if not exists shift text not null default 'day';

-- Only two values are allowed
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'task_plan_shift_check') then
    alter table task_plan add constraint task_plan_shift_check check (shift in ('day', 'night'));
  end if;
end $$;

-- Check: every row should show a shift
select shift, count(*) from task_plan group by shift;
