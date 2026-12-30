-- Run AFTER the new code is deployed. Safe to run again.
-- 1. Orders only through /api/order, which checks Turnstile
revoke execute on function place_order from public, anon, authenticated;
grant execute on function place_order to service_role;

-- 2. Visitors can open one shop by its address, but cannot list every shop's contacts
create or replace function public_shop(p_slug text) returns jsonb language sql stable security definer set search_path = public as $$
  select (to_jsonb(s) - 'owner') || jsonb_build_object('items', coalesce((select jsonb_agg(to_jsonb(i)) from items i where i.shop_id = s.id), '[]'::jsonb))
  from shops s where s.slug = p_slug $$;
revoke all on function public_shop from public;
grant execute on function public_shop to anon, authenticated;
drop policy if exists "read shops" on shops;

-- 3. An emailed code now lasts 30 days, not forever
create or replace function check_code(p_code text) returns boolean language plpgsql security definer set search_path = public as $$
declare r email_codes;
begin
  update email_codes set tries = tries + 1 where user_id = auth.uid() returning * into r;
  if r.hash is null or r.tries > 5 or r.expires < now() or r.hash <> sha256(convert_to(p_code || auth.uid(), 'utf8')) then return false; end if;
  update email_codes set hash = null where user_id = auth.uid();
  insert into verified_sessions values (auth.jwt()->>'session_id', auth.uid(), now() + interval '30 days')
  on conflict (session_id) do update set until = excluded.until;
  return true;
end $$;
update verified_sessions set until = now() + interval '30 days' where until > now() + interval '30 days';

-- 4. 5 codes a day per account instead of 10
create or replace function issue_code(p_user uuid) returns text language plpgsql security definer set search_path = public as $$
declare c text := lpad((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint % 1000000)::text, 6, '0'); r email_codes;
begin
  select * into r from email_codes where user_id = p_user for update;
  if r.sent_at > now() - interval '1 minute' or (r.day = current_date and r.sent >= 5) then return null; end if;
  insert into email_codes values (p_user, sha256(convert_to(c || p_user, 'utf8')), now() + interval '10 minutes', 0, now(), current_date, 1)
  on conflict (user_id) do update set hash = excluded.hash, expires = excluded.expires, tries = 0, sent_at = now(), day = current_date,
    sent = case when email_codes.day = current_date then email_codes.sent + 1 else 1 end;
  return c;
end $$;

notify pgrst, 'reload schema';
