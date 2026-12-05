-- Run once in the Supabase SQL Editor. Safe to run again.

-- Website settings: a draft copy for previewing and a published copy visitors see.
create table if not exists public.site_config (
  id text primary key check (id in ('draft', 'published')),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.site_config enable row level security;

drop policy if exists "Anyone can read site settings" on public.site_config;
create policy "Anyone can read site settings"
  on public.site_config for select to anon, authenticated using (true);

drop policy if exists "Admins can create site settings" on public.site_config;
create policy "Admins can create site settings"
  on public.site_config for insert to authenticated with check (true);

drop policy if exists "Admins can update site settings" on public.site_config;
create policy "Admins can update site settings"
  on public.site_config for update to authenticated using (true) with check (true);

drop policy if exists "Admins can discard drafts" on public.site_config;
create policy "Admins can discard drafts"
  on public.site_config for delete to authenticated using (id = 'draft');

-- Customer preorders: a copy of each order that is also emailed by Web3Forms.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  items text not null,
  total numeric not null,
  notes text
);

alter table public.orders enable row level security;

drop policy if exists "Anyone can submit an order" on public.orders;
create policy "Anyone can submit an order"
  on public.orders for insert to anon, authenticated with check (true);

drop policy if exists "Admins can read orders" on public.orders;
create policy "Admins can read orders"
  on public.orders for select to authenticated using (true);

drop policy if exists "Admins can delete orders" on public.orders;
create policy "Admins can delete orders"
  on public.orders for delete to authenticated using (true);

-- Photo storage for product and website photos.
insert into storage.buckets (id, name, public)
values ('site-photos', 'site-photos', true)
on conflict (id) do nothing;

drop policy if exists "Public can view site photos" on storage.objects;
create policy "Public can view site photos"
  on storage.objects for select to anon, authenticated using (bucket_id = 'site-photos');

drop policy if exists "Admins can upload site photos" on storage.objects;
create policy "Admins can upload site photos"
  on storage.objects for insert to authenticated with check (bucket_id = 'site-photos');

drop policy if exists "Admins can replace site photos" on storage.objects;
create policy "Admins can replace site photos"
  on storage.objects for update to authenticated
  using (bucket_id = 'site-photos') with check (bucket_id = 'site-photos');

drop policy if exists "Admins can delete site photos" on storage.objects;
create policy "Admins can delete site photos"
  on storage.objects for delete to authenticated using (bucket_id = 'site-photos');

grant usage on schema public to anon, authenticated;
grant select on public.site_config to anon, authenticated;
grant insert, update, delete on public.site_config to authenticated;
grant insert on public.orders to anon, authenticated;
grant select, delete on public.orders to authenticated;

-- The old winter toggle table is replaced by site_config. After uploading the
-- new website files, you can remove it by running:
-- drop table if exists public.preorder_settings;
