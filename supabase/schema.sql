-- Optional Supabase schema for SmogShield AI Community Impact Hub
-- Run this SQL in your Supabase SQL Editor if you connect SUPABASE_URL and keys.

create table if not exists public.community_actions (
  id text primary key,
  household_name text not null check (char_length(household_name) between 2 and 60),
  action_type text not null check (char_length(action_type) between 4 and 140),
  category text not null check (category in ('transport', 'household_energy', 'zero_burning', 'awareness')),
  co2_min_kg double precision not null check (co2_min_kg >= 0),
  co2_max_kg double precision not null check (co2_max_kg >= co2_min_kg),
  note text default '',
  created_at timestamptz not null default now()
);

alter table public.community_actions enable row level security;

create policy "Public read community actions"
  on public.community_actions
  for select
  using (true);

create policy "Authenticated insert community actions"
  on public.community_actions
  for insert
  with check (auth.role() = 'authenticated' or auth.role() = 'service_role');
