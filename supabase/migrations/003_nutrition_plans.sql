-- ============================================================================
-- Ernährungspläne (einmalig im Supabase SQL Editor ausführen)
-- Der Plan selbst (Tage → Mahlzeiten → Lebensmittel) liegt als JSON in "data".
-- ============================================================================
create table if not exists public.nutrition_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null default 'Mein Ernährungsplan',
  is_active boolean not null default true,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.nutrition_plans enable row level security;

drop policy if exists "NutritionPlans: eigene Pläne verwalten" on public.nutrition_plans;
create policy "NutritionPlans: eigene Pläne verwalten"
  on public.nutrition_plans for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
