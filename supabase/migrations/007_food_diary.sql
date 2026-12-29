-- ============================================================================
-- 007 – Ernährungstagebuch: gegessene Lebensmittel, Wasser, Tagesziele
-- ============================================================================
-- Einmal im Supabase SQL Editor ausführen. Kann mehrfach ausgeführt werden.
-- Alle Daten sind nur für die eigene Person sichtbar (Row Level Security).
-- Beim Löschen des Kontos werden sie automatisch mitgelöscht.
-- ============================================================================

-- Gegessene Lebensmittel (eine Zeile je Eintrag)
create table if not exists public.food_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null default current_date,
  meal text not null check (meal in ('breakfast', 'lunch', 'pre_workout', 'post_workout', 'dinner', 'snack', 'drinks')),
  food_id text,                 -- Lebensmittel aus der App-Datenbank (leer = eigene Angabe)
  name text not null,
  amount numeric,               -- Menge in der gewählten Einheit
  unit text,                    -- "g", "ml" oder Portionsname
  grams numeric,                -- umgerechnet in Gramm
  kcal numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists food_log_user_date on public.food_log (user_id, log_date);

alter table public.food_log enable row level security;
drop policy if exists "Ernährungstagebuch: eigene Einträge" on public.food_log;
create policy "Ernährungstagebuch: eigene Einträge" on public.food_log for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Getrunkenes Wasser (jeder Tipp auf "+250 ml" ist eine Zeile, so lässt er sich rückgängig machen)
create table if not exists public.water_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null default current_date,
  ml int not null check (ml between 1 and 5000),
  created_at timestamptz not null default now()
);
create index if not exists water_log_user_date on public.water_log (user_id, log_date);

alter table public.water_log enable row level security;
drop policy if exists "Wasser: eigene Einträge" on public.water_log;
create policy "Wasser: eigene Einträge" on public.water_log for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Eigene Tagesziele (sonst gelten die Ziele des aktiven Ernährungsplans)
create table if not exists public.diary_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  kcal_goal int,
  protein_goal int,
  carbs_goal int,
  fat_goal int,
  water_goal_ml int not null default 2500,
  updated_at timestamptz not null default now()
);

alter table public.diary_settings enable row level security;
drop policy if exists "Tagesziele: eigene" on public.diary_settings;
create policy "Tagesziele: eigene" on public.diary_settings for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
