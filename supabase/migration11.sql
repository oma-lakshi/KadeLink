-- when does the signed-in user get the next AI build back?
create or replace function scan_reset() returns timestamptz language sql stable security definer set search_path = public as $$
  select min(at) + interval '1 day' from scans where user_id = auth.uid() and at > now() - interval '1 day' $$;
revoke all on function scan_reset from public, anon;
grant execute on function scan_reset to authenticated;
