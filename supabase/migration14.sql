-- Parallel requests could pass the 20-a-day AI limit together: count one user's requests one at a time. Safe to run again.
create or replace function take_scan() returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if (select count(*) from scans where user_id = auth.uid() and at > now() - interval '1 day') >= 20 then return false; end if;
  insert into scans(user_id) values (auth.uid()); return true;
end $$;
