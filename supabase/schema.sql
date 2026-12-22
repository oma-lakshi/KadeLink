create table shops(
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  slug text unique not null check (slug ~ '^[a-z0-9-]{3,40}$'),
  name text not null check (char_length(name) between 2 and 60),
  whatsapp text not null check (whatsapp ~ '^94[0-9]{9}$'),
  created_at timestamptz default now());
create table items(
  id bigint generated always as identity primary key,
  shop_id uuid not null references shops on delete cascade,
  en text not null, si text, ta text,
  price numeric(10,2) not null check (price >= 0),
  available boolean not null default true);
alter table shops enable row level security;
alter table items enable row level security;
create policy "read shops" on shops for select using (true);
create policy "own shops" on shops for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());
create policy "read items" on items for select using (true);
create policy "own items" on items for all to authenticated
  using (exists(select 1 from shops s where s.id=shop_id and s.owner=auth.uid()))
  with check (exists(select 1 from shops s where s.id=shop_id and s.owner=auth.uid()));
grant select on shops, items to anon;
grant select, insert, update, delete on shops, items to authenticated;
