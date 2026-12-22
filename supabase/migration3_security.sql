-- 1. Orders only through a function: prices come from the database, never the browser
create or replace function place_order(p_shop uuid, p_customer text, p_phone text, p_note text, p_lines jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare oid uuid := gen_random_uuid(); tot numeric := 0; clean jsonb := '[]'; r record;
begin
  if char_length(trim(coalesce(p_customer,''))) not between 1 and 60 or char_length(coalesce(p_phone,'')) > 20
     or char_length(coalesce(p_note,'')) > 300 then raise exception 'bad input'; end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) not between 1 and 40 then raise exception 'bad lines'; end if;
  if (select count(*) from orders where shop_id = p_shop and created_at > now() - interval '10 minutes') >= 30
     then raise exception 'busy'; end if;
  for r in select i.en, i.price, least(greatest((l->>'qty')::int, 1), 50) q
           from jsonb_array_elements(p_lines) l
           join items i on i.id = (l->>'id')::bigint and i.shop_id = p_shop and i.available loop
    tot := tot + r.price * r.q;
    clean := clean || jsonb_build_object('name', r.en, 'qty', r.q, 'price', r.price);
  end loop;
  if jsonb_array_length(clean) = 0 then raise exception 'empty order'; end if;
  insert into orders(id, shop_id, customer, phone, note, lines, total)
    values (oid, p_shop, trim(p_customer), p_phone, p_note, clean, tot);
  return oid;
end $$;
revoke all on function place_order from public;
grant execute on function place_order to anon, authenticated;
drop policy "customers place orders" on orders;
revoke insert on orders from anon, authenticated;

-- 2. Daily limit on AI photo reads: 20 per user
create table scans(user_id uuid default auth.uid(), at timestamptz default now());
alter table scans enable row level security;
create function take_scan() returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  if (select count(*) from scans where user_id = auth.uid() and at > now() - interval '1 day') >= 20 then return false; end if;
  insert into scans(user_id) values (auth.uid()); return true;
end $$;
revoke all on function take_scan from public;
grant execute on function take_scan to authenticated;

-- 3. The 6-digit code is enforced by the database for anyone who set one up
create function mfa_ok() returns boolean language sql stable security definer set search_path = public, auth as $$
  select coalesce(auth.jwt()->>'aal','') = 'aal2'
      or not exists (select 1 from auth.mfa_factors where user_id = auth.uid() and status = 'verified') $$;
grant execute on function mfa_ok to authenticated;
do $$ declare t text; c text; begin
  foreach t in array array['shops','items'] loop
    foreach c in array array['insert','update','delete'] loop
      execute format('create policy %I on %I as restrictive for %s to authenticated %s', 'mfa_'||c, t, c,
        case c when 'insert' then 'with check (mfa_ok())' else 'using (mfa_ok())' end);
    end loop;
  end loop;
end $$;
create policy mfa_orders_read on orders as restrictive for select to authenticated using (mfa_ok());
create policy mfa_orders_edit on orders as restrictive for update to authenticated using (mfa_ok());

-- 4. Size and format limits, and a cap of 3 shops per owner
alter table shops add constraint ig_ok check (instagram is null or instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  add constraint len_ok check (char_length(coalesce(objective,'')) <= 300 and char_length(coalesce(hours,'')) <= 100
    and char_length(coalesce(address,'')) <= 200 and pg_column_size(brief) < 4000);
alter table items add constraint item_ok check (char_length(en) <= 80 and char_length(coalesce(si,'')) <= 80
  and char_length(coalesce(ta,'')) <= 80 and price <= 10000000);
create function cap_shops() returns trigger language plpgsql as $$
begin if (select count(*) from shops where owner = new.owner) >= 3 then raise exception 'shop limit'; end if; return new; end $$;
create trigger cap_shops before insert on shops for each row execute function cap_shops();
