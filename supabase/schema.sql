-- Palabras (Spanish Vocab Capture) — Supabase Postgres Schema & RLS
-- Run this script in your Supabase Dashboard -> SQL Editor.

create extension if not exists "pgcrypto";

-- 1. Shows
create table if not exists public.shows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  created_at timestamptz not null default now()
);

-- 2. Episodes
create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  show_id uuid not null references public.shows(id) on delete cascade,
  label text not null check (char_length(trim(label)) > 0),
  created_at timestamptz not null default now()
);

-- 3. Vocabulary Items
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('word', 'phrase', 'sentence')),
  text text not null check (char_length(trim(text)) > 0),
  normalized_text text not null,
  lemma text not null default '',
  translation text not null default '',
  pos text not null default '',
  note text not null default '',
  context_sentence text not null default '',
  show_id uuid references public.shows(id) on delete set null,
  episode_id uuid references public.episodes(id) on delete set null,
  episodes_seen uuid[] not null default '{}',
  seen_count integer not null default 1 check (seen_count >= 1),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists items_user_normalized_text_uidx
  on public.items (user_id, normalized_text);

create index if not exists items_user_show_idx
  on public.items (user_id, show_id);

create index if not exists items_user_episodes_seen_gin
  on public.items using gin (episodes_seen);

-- 4. Review States (SM-2)
create table if not exists public.review_states (
  item_id uuid primary key references public.items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  ease double precision not null default 2.5 check (ease >= 1.3),
  interval_days integer not null default 0 check (interval_days >= 0),
  repetitions integer not null default 0 check (repetitions >= 0),
  lapses integer not null default 0 check (lapses >= 0),
  due_at timestamptz not null default now(),
  last_reviewed_at timestamptz
);

create index if not exists review_states_user_due_idx
  on public.review_states (user_id, due_at);

-- 5. User Settings
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_show_id uuid references public.shows(id) on delete set null,
  current_episode_id uuid references public.episodes(id) on delete set null,
  review_direction text not null default 'es_en' check (review_direction in ('es_en', 'en_es')),
  accent_sensitive boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Automatic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists items_set_updated_at on public.items;
create trigger items_set_updated_at
  before update on public.items
  for each row execute function public.set_updated_at();

drop trigger if exists user_settings_set_updated_at on public.user_settings;
create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

-- Row Level Security (RLS)
alter table public.shows enable row level security;
alter table public.episodes enable row level security;
alter table public.items enable row level security;
alter table public.review_states enable row level security;
alter table public.user_settings enable row level security;

drop policy if exists "shows_owner_all" on public.shows;
create policy "shows_owner_all" on public.shows
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "episodes_owner_all" on public.episodes;
create policy "episodes_owner_all" on public.episodes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "items_owner_all" on public.items;
create policy "items_owner_all" on public.items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "review_states_owner_all" on public.review_states;
create policy "review_states_owner_all" on public.review_states
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "user_settings_owner_all" on public.user_settings;
create policy "user_settings_owner_all" on public.user_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 6. Grammar progress: one SM-2 schedule per lesson.
-- Lesson content lives in src/lib/grammar-lessons.ts; lesson_id is its id.
create table if not exists public.grammar_states (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,
  ease double precision not null default 2.5 check (ease >= 1.3),
  interval_days integer not null default 0 check (interval_days >= 0),
  repetitions integer not null default 0 check (repetitions >= 0),
  lapses integer not null default 0 check (lapses >= 0),
  due_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  primary key (user_id, lesson_id)
);

alter table public.grammar_states enable row level security;

drop policy if exists "grammar_states_owner_all" on public.grammar_states;
create policy "grammar_states_owner_all" on public.grammar_states
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 7. Topic words: AI suggestions for topics the learner picked. Refused ones
-- stay here so they are not suggested again.
create table if not exists public.topic_words (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  topic text not null,
  word text not null check (char_length(trim(word)) > 0),
  article text not null default '' check (article in ('', 'el', 'la', 'los', 'las')),
  pos text not null default '',
  translation text not null,
  example text not null default '',
  example_meaning text not null default '',
  refused boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.topic_words enable row level security;

drop policy if exists "topic_words_owner_all" on public.topic_words;
create policy "topic_words_owner_all" on public.topic_words
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on public.topic_words to authenticated;
