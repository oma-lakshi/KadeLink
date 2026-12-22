alter table shops add column instagram text, add column objective text, add column hours text,
  add column address text, add column modules text[] default '{menu,orders}', add column brief jsonb default '{}';
create table orders(
  id uuid primary key, shop_id uuid not null references shops on delete cascade,
  customer text not null check (char_length(customer) between 1 and 60),
  phone text check (char_length(phone) <= 20), note text check (char_length(note) <= 300),
  lines jsonb not null, total numeric(10,2) not null, status text not null default 'new'
  check (status in ('new','preparing','done')), created_at timestamptz default now());
alter table orders enable row level security;
create policy "customers place orders" on orders for insert to anon, authenticated with check (true);
create policy "owner reads orders" on orders for select to authenticated
  using (exists(select 1 from shops s where s.id=shop_id and s.owner=auth.uid()));
create policy "owner updates orders" on orders for update to authenticated
  using (exists(select 1 from shops s where s.id=shop_id and s.owner=auth.uid()));
grant insert on orders to anon; grant select, insert, update on orders to authenticated;
