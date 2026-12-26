-- Step 21: mandatory daily tasks.
-- A mandatory task can not be removed from the task list, and it is always on the daily list
-- (today and future days). The manager can tick / untick "Mandatory" in Manage tasks.
-- Run in the NEW Supabase project (the one in .env.local), SQL Editor. Safe to run more than once.

alter table task_templates add column if not exists mandatory boolean not null default false;

-- The 3 tasks that must be done every day
update task_templates
set mandatory = true, archived_at = null
where title in ('Điểm danh giờ đến', 'Điểm danh giờ về', 'Vệ sinh sáng');

-- Check: these 3 rows should show mandatory = true
select id, title, mandatory, require_photo from task_templates where mandatory order by sort_order, id;
