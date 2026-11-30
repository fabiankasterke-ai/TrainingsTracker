-- ============================================================================
-- TrainingsTracker – Supabase Datenbankschema
-- ============================================================================
-- Anleitung:
-- 1. Supabase-Projekt anlegen (https://supabase.com -> New Project)
-- 2. Im Supabase Dashboard -> SQL Editor -> "New query"
-- 3. Diesen kompletten Inhalt einfügen und "Run" klicken
-- 4. Danach in Project Settings -> API die "Project URL" und den
--    "anon public" Key kopieren und in js/config.js eintragen
-- ============================================================================

-- Erweiterung für UUID-Generierung (auf Supabase i.d.R. schon aktiv)
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Profile (optionaler Anzeigename pro Nutzer)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Profile: eigenes Profil lesen"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Profile: eigenes Profil anlegen"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Profile: eigenes Profil bearbeiten"
  on public.profiles for update
  using (auth.uid() = id);

-- Automatisch ein Profil anlegen, wenn sich jemand neu registriert
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Trainingspläne
-- ----------------------------------------------------------------------------
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null default 'Mein Trainingsplan',
  is_active boolean not null default true,
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.plans enable row level security;

create policy "Plans: eigene Pläne verwalten"
  on public.plans for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- Trainingsblöcke (Mesozyklen, z.B. "Block 1 – Kraftaufbau, 4 Wochen")
-- ----------------------------------------------------------------------------
create table if not exists public.blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plan_id uuid not null references public.plans (id) on delete cascade,
  name text not null default 'Neuer Block',
  notes text,
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.blocks enable row level security;

create policy "Blocks: eigene Blöcke verwalten"
  on public.blocks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- Trainingstage (1–7 pro Block, frei benennbar, z.B. "Tag 1 – Push")
-- ----------------------------------------------------------------------------
create table if not exists public.training_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  block_id uuid not null references public.blocks (id) on delete cascade,
  name text not null default 'Neuer Trainingstag',
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.training_days enable row level security;

create policy "TrainingDays: eigene Trainingstage verwalten"
  on public.training_days for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- Übungen (gruppiert per section_name, z.B. "Warm-up", "Hauptteil", "Superset A")
-- ----------------------------------------------------------------------------
create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  training_day_id uuid not null references public.training_days (id) on delete cascade,
  section_name text not null default 'Hauptteil',
  section_order int not null default 0,
  name text not null default 'Neue Übung',
  target_sets int not null default 3,
  target_reps text not null default '8-12',
  notes text,
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.exercises enable row level security;

create policy "Exercises: eigene Übungen verwalten"
  on public.exercises for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- Logs (tatsächlich trainierte Gewichte/Wiederholungen je Satz und Datum)
-- ----------------------------------------------------------------------------
create table if not exists public.logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  workout_date date not null default current_date,
  set_index int not null default 1,
  weight numeric,
  reps int,
  created_at timestamptz not null default now()
);

alter table public.logs enable row level security;

create policy "Logs: eigene Logs verwalten"
  on public.logs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists logs_exercise_date_idx
  on public.logs (exercise_id, workout_date desc, set_index);

-- Verhindert Duplikate & ermöglicht "Upsert": pro Übung/Datum/Satz nur ein Eintrag.
-- Speichert man am selben Tag erneut, wird der bestehende Wert einfach aktualisiert.
alter table public.logs
  add constraint logs_unique_entry unique (exercise_id, workout_date, set_index);

-- ----------------------------------------------------------------------------
-- Ernährungspläne (Plan als JSON: Tage → Mahlzeiten → Lebensmittel)
-- ----------------------------------------------------------------------------
create table if not exists public.nutrition_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null default 'Mein Ernährungsplan',
  is_active boolean not null default true,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.nutrition_plans enable row level security;

create policy "NutritionPlans: eigene Pläne verwalten"
  on public.nutrition_plans for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- Notizen-Übersicht: Änderungsdatum + "erledigt"-Haken für Übungsnotizen
-- ============================================================================
alter table public.exercises add column if not exists notes_updated_at timestamptz;
alter table public.exercises add column if not exists notes_done boolean not null default false;

-- Bestehende Notizen bekommen als Startdatum das Anlagedatum der Übung
update public.exercises
   set notes_updated_at = coalesce(notes_updated_at, created_at)
 where notes is not null and notes_updated_at is null;

-- Datum automatisch setzen, sobald eine Notiz angelegt oder geändert wird
create or replace function public.touch_exercise_notes()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    if new.notes is not null then
      new.notes_updated_at := now();
    end if;
  elsif new.notes is distinct from old.notes then
    new.notes_updated_at := case when new.notes is null then null else now() end;
    if new.notes is null then
      new.notes_done := false;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists exercises_touch_notes on public.exercises;
create trigger exercises_touch_notes
  before insert or update on public.exercises
  for each row execute function public.touch_exercise_notes();

-- ----------------------------------------------------------------------------
-- Fertig! Alle Tabellen sind über Row Level Security so abgesichert, dass
-- jede:r Nutzer:in ausschließlich die eigenen Daten sehen und bearbeiten kann.
-- ----------------------------------------------------------------------------
