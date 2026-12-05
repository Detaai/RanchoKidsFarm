-- Run once in the Supabase SQL Editor. Anyone can change this setting: the
-- admin page is intentionally unlisted, not authenticated.
create table if not exists public.preorder_settings (
  season text primary key check (season = 'winter'),
  enabled boolean not null default true
);

insert into public.preorder_settings (season, enabled)
values ('winter', true)
on conflict (season) do nothing;

alter table public.preorder_settings enable row level security;
grant usage on schema public to anon, authenticated;
grant select on public.preorder_settings to anon, authenticated;
grant update (enabled) on public.preorder_settings to anon, authenticated;

drop policy if exists "Anyone can read preorder settings" on public.preorder_settings;
create policy "Anyone can read preorder settings"
  on public.preorder_settings for select to anon, authenticated using (true);
drop policy if exists "Anyone can change preorder availability" on public.preorder_settings;
create policy "Anyone can change preorder availability"
  on public.preorder_settings for update to anon, authenticated
  using (season = 'winter') with check (season = 'winter');
