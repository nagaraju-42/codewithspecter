-- CodeWithSpecter: Streamlined Schema Cleanup & Admin Role Grant
-- Safe & idempotent: paste into Supabase Dashboard -> SQL Editor and click Run.

-- 1. Promote nagarajumundrathi2004@gmail.com to Admin inside auth.users JWT metadata
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
where lower(email) = 'nagarajumundrathi2004@gmail.com';

-- 2. Remove legacy excluded feature tables so Supabase Table Editor matches your 4 sheets
drop table if exists public.study_plans cascade;
drop table if exists public.aptitude_attempts cascade;
drop table if exists public.aptitude_questions cascade;
drop table if exists public.aptitude_tests cascade;
drop table if exists public.aptitude_topics cascade;
drop table if exists public.cool_notes cascade;
drop table if exists public.resume_templates cascade;

-- 3. Restrict collections.kind strictly to the 4 kept workspace sheets
alter table public.collections drop constraint if exists collections_kind_check;
alter table public.collections
  add constraint collections_kind_check check (
    kind in ('dsa_sheet', 'dsa_pattern', 'package_dsa', 'sql_sheet')
  );

-- 4. Verify admin role status
select
  id,
  email,
  raw_app_meta_data ->> 'role' as app_role
from auth.users
where lower(email) = 'nagarajumundrathi2004@gmail.com';
