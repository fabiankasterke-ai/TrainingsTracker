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
