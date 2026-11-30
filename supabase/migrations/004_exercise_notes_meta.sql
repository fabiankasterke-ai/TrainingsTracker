-- ============================================================================
-- Notizen-Übersicht: Änderungsdatum + "erledigt"-Haken für Übungsnotizen
-- (einmalig im Supabase SQL Editor ausführen)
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
