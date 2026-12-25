-- ============================================================================
-- CodeWithSpecter — Complete PostgreSQL Schema, Indexes, Storage & RLS
-- Follows Supabase Postgres Best Practices (RLS subselect caching, FK indexes,
-- private schema trigger, app_metadata admin gate, zero public SECURITY DEFINER)
-- ============================================================================

create extension if not exists pgcrypto;

-- Private schema for internal trigger/helper logic (not exposed via PostgREST)
create schema if not exists private;

-- Helper expression convention for admin checks:
-- ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'

-- ----------------------------------------------------------------------------
-- 1. User Profiles
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Admin can view all profiles"
  on public.profiles for select
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, 'Learner'), '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(excluded.full_name, public.profiles.full_name),
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure private.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. Site Settings & Home Page Showcase Blocks (Admin Editable)
-- ----------------------------------------------------------------------------
create table if not exists public.site_settings (
  id text primary key default 'default',
  brand_name text not null default 'CodeWithSpecter',
  hero_badge_text text not null default 'Free 24/7 Java Course & Coding Vault',
  hero_title_before text not null default 'Your',
  hero_title_highlight text not null default 'Structured Path',
  hero_title_after text not null default 'To Master Java & DSA',
  hero_subtitle text not null default 'Every solved problem, clean Java implementation, whiteboard flow, and interview roadmap from our YouTube series — organized in one distraction-free workspace.',
  primary_cta_label text not null default 'Get Started for Free',
  secondary_cta_label text not null default 'Planly Study Roadmap',
  youtube_url text not null default 'https://www.youtube.com/@HeyNagaraju',
  community_url text not null default 'https://www.youtube.com/@HeyNagaraju',
  community_label text not null default 'YouTube Series',
  show_marquee boolean not null default true,
  marquee_heading text not null default 'Built For Consistent Problem Solvers',
  show_faq boolean not null default true,
  footer_tagline text not null default 'CodeWithSpecter — Java Series & Coding Vault',
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

create policy "Anyone can read site settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

create policy "Admin can manage site settings"
  on public.site_settings for all
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create table if not exists public.home_showcase_items (
  id uuid primary key default gen_random_uuid(),
  block_type text not null check (block_type in ('feature', 'marquee', 'faq')),
  category text not null default 'Features & Functionality',
  eyebrow text not null default '',
  title text not null,
  body text not null default '',
  badge_meta text not null default '',
  row_group integer not null default 1,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists home_showcase_block_idx on public.home_showcase_items (block_type, is_published, sort_order);

alter table public.home_showcase_items enable row level security;

create policy "Anyone can read published home showcase items"
  on public.home_showcase_items for select
  to anon, authenticated
  using (is_published = true or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can manage home showcase items"
  on public.home_showcase_items for all
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- ----------------------------------------------------------------------------
-- 3. Collections (Sheets, Playlists, Core Subjects, Role/Interview/HR/Cold Email)
-- ----------------------------------------------------------------------------
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  kind text not null check (
    kind in (
      'dsa_sheet',
      'company_dsa',
      'dsa_pattern',
      'package_dsa',
      'sql_sheet',
      'system_design_sheet',
      'dsa_playlist',
      'core_subject',
      'sd_playlist',
      'role_wise',
      'interview_qa',
      'hr_qa',
      'cold_email'
    )
  ),
  sub_category text not null default '',
  title text not null,
  description text not null default '',
  badge_text text not null default '',
  cover_image_url text,
  icon_name text not null default 'Code2',
  metadata jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists collections_kind_sort_idx on public.collections (kind, is_published, sort_order);

alter table public.collections enable row level security;

create policy "Authenticated users can read published collections"
  on public.collections for select
  to authenticated
  using (is_published = true or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can manage collections"
  on public.collections for all
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- ----------------------------------------------------------------------------
-- 4. Collection Sections (1-level or 2-level nested accordions)
-- ----------------------------------------------------------------------------
create table if not exists public.collection_sections (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.collections(id) on delete cascade,
  parent_section_id uuid references public.collection_sections(id) on delete cascade,
  title text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists collection_sections_coll_idx on public.collection_sections (collection_id, sort_order);
create index if not exists collection_sections_parent_idx on public.collection_sections (parent_section_id);

alter table public.collection_sections enable row level security;

create policy "Authenticated users can read collection sections"
  on public.collection_sections for select
  to authenticated
  using (
    exists (
      select 1 from public.collections c
      where c.id = collection_id
        and (c.is_published = true or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
    )
  );

create policy "Admin can manage collection sections"
  on public.collection_sections for all
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- ----------------------------------------------------------------------------
-- 5. Items (Solved Java Problems, Questions, Playlist Videos, Cold Emails)
-- ----------------------------------------------------------------------------
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.collections(id) on delete cascade,
  section_id uuid references public.collection_sections(id) on delete set null,
  title text not null,
  episode_label text not null default '',
  difficulty text not null default 'Easy' check (difficulty in ('Easy', 'Medium', 'Hard', 'Beginner')),
  problem_statement text not null default '',
  answer_markdown text not null default '',
  code_snippet text not null default '',
  code_language text not null default 'java',
  time_complexity text not null default '',
  space_complexity text not null default '',
  practice_url text,
  practice_platform text not null default '',
  youtube_url text,
  article_url text,
  whiteboard_image_url text,
  tags text[] not null default '{}',
  company_tags text[] not null default '{}',
  package_tier text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists items_collection_idx on public.items (collection_id, is_published, sort_order);
create index if not exists items_section_idx on public.items (section_id, sort_order);

alter table public.items enable row level security;

create policy "Authenticated users can read published items"
  on public.items for select
  to authenticated
  using (is_published = true or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can manage items"
  on public.items for all
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- ----------------------------------------------------------------------------
-- 6. User Progress & Bookmarks (Drives Checkboxes, Stars, Streak & Charts)
-- ----------------------------------------------------------------------------
create table if not exists public.user_item_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null references public.items(id) on delete cascade,
  is_completed boolean not null default false,
  is_bookmarked boolean not null default false,
  personal_note text not null default '',
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, item_id)
);

create index if not exists user_item_progress_user_idx on public.user_item_progress (user_id, completed_at);
create index if not exists user_item_progress_item_idx on public.user_item_progress (item_id);

alter table public.user_item_progress enable row level security;

create policy "Users can view own item progress"
  on public.user_item_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own item progress"
  on public.user_item_progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own item progress"
  on public.user_item_progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own item progress"
  on public.user_item_progress for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 7. Planly Custom Study Roadmaps
-- ----------------------------------------------------------------------------
create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  duration_days integer not null default 60,
  target_date date,
  selected_collection_ids uuid[] not null default '{}',
  selected_section_ids uuid[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists study_plans_user_idx on public.study_plans (user_id, created_at desc);

alter table public.study_plans enable row level security;

create policy "Users can view own study plans"
  on public.study_plans for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own study plans"
  on public.study_plans for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own study plans"
  on public.study_plans for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own study plans"
  on public.study_plans for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 8. Aptitude Arena (Topics -> Timed Tests -> Questions -> User Attempts)
-- ----------------------------------------------------------------------------
create table if not exists public.aptitude_topics (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null default 'Technical' check (category in ('Technical', 'Non Technical')),
  description text not null default '',
  icon_name text not null default 'Trophy',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.aptitude_topics enable row level security;

create policy "Authenticated users can read published aptitude topics"
  on public.aptitude_topics for select
  to authenticated
  using (is_published = true or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can manage aptitude topics"
  on public.aptitude_topics for all
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create table if not exists public.aptitude_tests (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.aptitude_topics(id) on delete cascade,
  slug text not null,
  title text not null,
  duration_minutes integer not null default 30,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  unique (topic_id, slug)
);

create index if not exists aptitude_tests_topic_idx on public.aptitude_tests (topic_id, sort_order);

alter table public.aptitude_tests enable row level security;

create policy "Authenticated users can read published aptitude tests"
  on public.aptitude_tests for select
  to authenticated
  using (is_published = true or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can manage aptitude tests"
  on public.aptitude_tests for all
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create table if not exists public.aptitude_questions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.aptitude_tests(id) on delete cascade,
  question_number integer not null default 1,
  difficulty text not null default 'Easy' check (difficulty in ('Easy', 'Medium', 'Hard')),
  marks integer not null default 1,
  prompt text not null,
  options jsonb not null default '[]'::jsonb,
  correct_index integer not null default 0,
  explanation text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists aptitude_questions_test_idx on public.aptitude_questions (test_id, question_number);

alter table public.aptitude_questions enable row level security;

create policy "Authenticated users can read aptitude questions"
  on public.aptitude_questions for select
  to authenticated
  using (
    exists (
      select 1 from public.aptitude_tests t
      where t.id = test_id
        and (t.is_published = true or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
    )
  );

create policy "Admin can manage aptitude questions"
  on public.aptitude_questions for all
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create table if not exists public.aptitude_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  test_id uuid not null references public.aptitude_tests(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  marked_ids text[] not null default '{}',
  bookmarked_ids text[] not null default '{}',
  score integer not null default 0,
  max_score integer not null default 0,
  time_spent_seconds integer not null default 0,
  submitted_at timestamptz not null default now()
);

create index if not exists aptitude_attempts_user_idx on public.aptitude_attempts (user_id, submitted_at desc);
create index if not exists aptitude_attempts_test_idx on public.aptitude_attempts (test_id);

alter table public.aptitude_attempts enable row level security;

create policy "Users can view own aptitude attempts"
  on public.aptitude_attempts for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own aptitude attempts"
  on public.aptitude_attempts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 9. Cool Notes (PDF Preview Modal) & Resume Templates
-- ----------------------------------------------------------------------------
create table if not exists public.cool_notes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  topic text not null default 'Java',
  description text not null default '',
  file_url text not null,
  preview_url text,
  published_label text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists cool_notes_sort_idx on public.cool_notes (is_published, sort_order);

alter table public.cool_notes enable row level security;

create policy "Authenticated users can read published cool notes"
  on public.cool_notes for select
  to authenticated
  using (is_published = true or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can manage cool notes"
  on public.cool_notes for all
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create table if not exists public.resume_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'SDE / Fresher',
  description text not null default '',
  thumbnail_url text not null default '',
  file_url text not null,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists resume_templates_sort_idx on public.resume_templates (is_published, sort_order);

alter table public.resume_templates enable row level security;

create policy "Authenticated users can read published resume templates"
  on public.resume_templates for select
  to authenticated
  using (is_published = true or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can manage resume templates"
  on public.resume_templates for all
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- ----------------------------------------------------------------------------
-- 10. Storage Bucket ('specter-assets') for Whiteboards, PDFs, Resumes & Covers
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('specter-assets', 'specter-assets', true)
on conflict (id) do nothing;

create policy "Public read access for specter-assets"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'specter-assets');

create policy "Admin upload access for specter-assets"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'specter-assets'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "Admin update access for specter-assets"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'specter-assets'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  )
  with check (
    bucket_id = 'specter-assets'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "Admin delete access for specter-assets"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'specter-assets'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

-- ----------------------------------------------------------------------------
-- 11. Default Row for Site Settings
-- ----------------------------------------------------------------------------
insert into public.site_settings (id)
values ('default')
on conflict (id) do nothing;
