-- One emailed code per Google sign-in: it stays valid until that sign-in ends. Safe to run again.
create or replace function check_code(p_code text) returns boolean language plpgsql security definer set search_path = public as $$
declare r email_codes;
begin
  update email_codes set tries = tries + 1 where user_id = auth.uid() returning * into r;
  if r.hash is null or r.tries > 5 or r.expires < now() or r.hash <> sha256(convert_to(p_code || auth.uid(), 'utf8')) then return false; end if;
  update email_codes set hash = null where user_id = auth.uid();
  insert into verified_sessions values (auth.jwt()->>'session_id', auth.uid(), 'infinity')
  on conflict (session_id) do update set until = excluded.until;
  return true;
end $$;
update verified_sessions set until = 'infinity' where until > now();
