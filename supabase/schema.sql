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


-- ============================================================================
-- 005 – Trainer-Zugang, Trainingsbereich, Datenschutz-Einwilligung,
--       Check-ins und Termine
-- ============================================================================
-- Einmal im Supabase SQL Editor ausführen (New query -> einfügen -> Run).
-- Kann gefahrlos mehrfach ausgeführt werden.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Profile: Rolle, Trainingsbereich, Trainer-Verknüpfung, Einwilligungen
-- ----------------------------------------------------------------------------
alter table public.profiles add column if not exists role text not null default 'athlete';
alter table public.profiles add column if not exists training_focus text[] not null default '{}';
alter table public.profiles add column if not exists coach_id uuid references public.profiles (id) on delete set null;
alter table public.profiles add column if not exists invite_code text unique;
alter table public.profiles add column if not exists checkins_per_month int not null default 2;
alter table public.profiles add column if not exists privacy_version text;
alter table public.profiles add column if not exists privacy_accepted_at timestamptz;
alter table public.profiles add column if not exists health_consent_at timestamptz;
alter table public.profiles add column if not exists coach_share_consent boolean not null default false;
alter table public.profiles add column if not exists onboarded_at timestamptz;

do $$ begin
  alter table public.profiles add constraint profiles_role_check check (role in ('athlete', 'coach'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.profiles add constraint profiles_checkins_check check (checkins_per_month between 1 and 4);
exception when duplicate_object then null; end $$;

-- Trainer sieht die Profile seiner Kunden (nur lesen)
drop policy if exists "Profile: Trainer liest Kunden" on public.profiles;
create policy "Profile: Trainer liest Kunden"
  on public.profiles for select
  using (coach_id = auth.uid());

-- Kunde sieht Name und Bereich seines Trainers (Hilfsfunktion ohne RLS-Schleife)
create or replace function public.my_coach_id()
returns uuid language sql stable security definer set search_path = public
as $$ select coach_id from public.profiles where id = auth.uid() $$;

drop policy if exists "Profile: Kunde liest Trainer" on public.profiles;
create policy "Profile: Kunde liest Trainer"
  on public.profiles for select
  using (id = public.my_coach_id());

-- Neue Nutzer: Rolle aus der Registrierung übernehmen (nur athlete/coach)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    case when new.raw_user_meta_data->>'role' = 'coach' then 'coach' else 'athlete' end
  );
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- Einwilligungen (Nachweis: wer hat wann welcher Fassung zugestimmt/widerrufen)
-- ----------------------------------------------------------------------------
create table if not exists public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null,          -- privacy | health | coach_share | coach_terms
  version text not null,
  granted boolean not null,
  created_at timestamptz not null default now()
);
alter table public.consents enable row level security;
drop policy if exists "Einwilligungen: eigene lesen" on public.consents;
create policy "Einwilligungen: eigene lesen" on public.consents for select using (auth.uid() = user_id);
drop policy if exists "Einwilligungen: eigene anlegen" on public.consents;
create policy "Einwilligungen: eigene anlegen" on public.consents for insert with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- Check-ins (Kunde füllt aus, verknüpfter Trainer liest und antwortet)
-- ----------------------------------------------------------------------------
create table if not exists public.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  mood int,          -- 1–5 Gesamtgefühl
  energy int,        -- 1–5
  sleep int,         -- 1–5
  stress int,        -- 1–5 (5 = sehr gestresst)
  nutrition int,     -- 1–5 Ernährung eingehalten
  sessions_done int, -- Trainingseinheiten seit dem letzten Check-in
  went_well text,
  difficult text,
  questions text,
  coach_reply text,
  coach_reply_at timestamptz
);
create index if not exists checkins_user_idx on public.checkins (user_id, created_at desc);
alter table public.checkins enable row level security;

drop policy if exists "Check-ins: eigene verwalten" on public.checkins;
create policy "Check-ins: eigene verwalten" on public.checkins for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Check-ins: Trainer liest" on public.checkins;
create policy "Check-ins: Trainer liest" on public.checkins for select
  using (exists (
    select 1 from public.profiles p
    where p.id = checkins.user_id and p.coach_id = auth.uid() and p.coach_share_consent
  ));

-- ----------------------------------------------------------------------------
-- Termine (Trainer legt fest, Kunde sieht sie)
-- ----------------------------------------------------------------------------
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id uuid not null references auth.users (id) on delete cascade,
  starts_at timestamptz not null,
  duration_min int not null default 30,
  kind text not null default 'checkin',
  note text,
  created_at timestamptz not null default now()
);
create index if not exists appointments_client_idx on public.appointments (client_id, starts_at);
alter table public.appointments enable row level security;

drop policy if exists "Termine: Trainer verwaltet" on public.appointments;
create policy "Termine: Trainer verwaltet" on public.appointments for all
  using (coach_id = auth.uid())
  with check (
    coach_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = client_id and p.coach_id = auth.uid())
  );

drop policy if exists "Termine: Kunde liest" on public.appointments;
create policy "Termine: Kunde liest" on public.appointments for select
  using (client_id = auth.uid());

-- ----------------------------------------------------------------------------
-- Funktionen für Trainer und Kunden (laufen mit Prüfung auf den Aufrufer)
-- ----------------------------------------------------------------------------

-- Trainer: eigenen Einladungscode holen (wird beim ersten Mal erzeugt)
create or replace function public.ensure_invite_code()
returns text language plpgsql security definer set search_path = public
as $$
declare
  c text;
  chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- ohne 0/O/1/I
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'coach') then
    raise exception 'Nur für Trainer';
  end if;
  select invite_code into c from public.profiles where id = auth.uid();
  if c is not null then return c; end if;
  loop
    c := '';
    for i in 1..6 loop
      c := c || substr(chars, 1 + floor(random() * length(chars))::int, 1);
    end loop;
    exit when not exists (select 1 from public.profiles where invite_code = c);
  end loop;
  update public.profiles set invite_code = c where id = auth.uid();
  return c;
end;
$$;


-- Kunde: mit Trainer per Code verknüpfen; gibt den Namen des Trainers zurück
create or replace function public.link_coach(code text)
returns text language plpgsql security definer set search_path = public
as $$
declare cid uuid; cname text;
begin
  select id, display_name into cid, cname from public.profiles
   where invite_code = upper(trim(code)) and role = 'coach';
  if cid is null then raise exception 'Code nicht gefunden'; end if;
  if cid = auth.uid() then raise exception 'Das ist dein eigener Code'; end if;
  update public.profiles set coach_id = cid where id = auth.uid();
  return cname;
end;
$$;

-- Trainer: Übersicht seiner Kunden (letztes Training ohne Einsicht in die Pläne)
create or replace function public.coach_clients()
returns table (
  id uuid, display_name text, training_focus text[], checkins_per_month int,
  coach_share_consent boolean, last_workout date, workouts_30d int,
  last_checkin timestamptz, next_appointment timestamptz
)
language sql stable security definer set search_path = public
as $$
  select p.id, p.display_name, p.training_focus, p.checkins_per_month, p.coach_share_consent,
    case when p.coach_share_consent then (select max(l.workout_date) from public.logs l where l.user_id = p.id) end,
    case when p.coach_share_consent then (select count(distinct l.workout_date)::int from public.logs l
       where l.user_id = p.id and l.workout_date >= current_date - 30) end,
    case when p.coach_share_consent then (select max(c.created_at) from public.checkins c where c.user_id = p.id) end,
    (select min(a.starts_at) from public.appointments a
      where a.client_id = p.id and a.coach_id = auth.uid() and a.starts_at >= now() - interval '2 hours')
  from public.profiles p
  where p.coach_id = auth.uid()
  order by p.display_name
$$;

-- Trainer: Check-in-Häufigkeit eines Kunden festlegen (1–4 pro Monat)
create or replace function public.set_client_checkins(client uuid, per_month int)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if per_month not between 1 and 4 then raise exception '1 bis 4 pro Monat'; end if;
  update public.profiles set checkins_per_month = per_month
   where id = client and coach_id = auth.uid();
  if not found then raise exception 'Kein Kunde von dir'; end if;
end;
$$;

-- Trainer: auf einen Check-in antworten
create or replace function public.reply_checkin(checkin uuid, reply text)
returns void language plpgsql security definer set search_path = public
as $$
begin
  update public.checkins c set coach_reply = nullif(trim(reply), ''), coach_reply_at = now()
   where c.id = checkin and exists (
     select 1 from public.profiles p
      where p.id = c.user_id and p.coach_id = auth.uid() and p.coach_share_consent);
  if not found then raise exception 'Kein Check-in deiner Kunden'; end if;
end;
$$;

-- Nutzer: eigenes Konto mit allen Daten endgültig löschen
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth
as $$
begin
  delete from auth.users where id = auth.uid();
end;
$$;

grant execute on function public.my_coach_id(), public.ensure_invite_code(), public.link_coach(text),
  public.coach_clients(), public.set_client_checkins(uuid, int), public.reply_checkin(uuid, text),
  public.delete_my_account() to authenticated;

-- ============================================================================
-- Ernährungstagebuch (Migration 007)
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
