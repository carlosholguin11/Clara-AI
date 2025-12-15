create extension if not exists "pgcrypto";

create table if not exists public.student_profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  age integer not null,
  location text,
  school_metadata jsonb not null default '{}'::jsonb,
  learning_style_analysis text,
  created_at timestamptz not null default now()
);

comment on table public.student_profiles is 'Stores onboarding answers for Clara to build student study plans.';
comment on column public.student_profiles.school_metadata is 'JSONB blob for degree, branch, and subject lists.';
