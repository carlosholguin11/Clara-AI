create table if not exists public.study_resources (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null,
  title text not null,
  url text not null,
  type text check (type in ('video','pdf','web')) default 'web',
  tags text[] default '{}',
  created_at timestamptz not null default now()
);

comment on table public.study_resources is 'Resources generated for a student study plan.';
comment on column public.study_resources.tags is 'Array of topical tags for filtering (e.g., algebra, geometry, madrid).';
