-- ============================================================================
-- 006 – Korrektur: Trainer-Code ohne pgcrypto erzeugen
-- ============================================================================
-- In Supabase liegt pgcrypto im Schema "extensions", deshalb fand die Funktion
-- aus 005 gen_random_bytes() nicht. Diese Fassung nutzt nur random().
-- Einmal im Supabase SQL Editor ausführen. Kann mehrfach ausgeführt werden.
-- ============================================================================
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

grant execute on function public.ensure_invite_code() to authenticated;
