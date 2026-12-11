-- Run once in the Supabase SQL editor.
-- 1. Progress, one row per user per item (exercise, flashcard, lesson).
create table if not exists public.progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.progress enable row level security;
create policy "own progress: read"   on public.progress for select using (auth.uid() = user_id);
create policy "own progress: insert" on public.progress for insert with check (auth.uid() = user_id);
create policy "own progress: update" on public.progress for update using (auth.uid() = user_id);
create policy "own progress: delete" on public.progress for delete using (auth.uid() = user_id);

-- 2. Display names.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  lang text default 'zh'
);
alter table public.profiles enable row level security;
create policy "own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

-- 3. Private storage bucket for the textbook content and audio (signed-in users only).
insert into storage.buckets (id, name, public) values ('content', 'content', false)
  on conflict (id) do nothing;
create policy "signed-in users read content" on storage.objects
  for select to authenticated using (bucket_id = 'content');
