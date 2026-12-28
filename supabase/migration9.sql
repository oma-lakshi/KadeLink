-- Email codes. Safe to run more than once, and replaces migration8.
-- Run after schema.sql and migrations 2 to 7.
create table if not exists email_codes(user_id uuid primary key, hash bytea, expires timestamptz, tries int default 0, sent_at timestamptz, day date, sent int default 0);
create table if not exists verified_sessions(session_id text primary key, user_id uuid not null, until timestamptz not null);
alter table email_codes enable row level security;
alter table verified_sessions enable row level security;

create or replace function issue_code(p_user uuid) returns text language plpgsql security definer set search_path = public as $$
declare c text := lpad((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint % 1000000)::text, 6, '0'); r email_codes;
begin
  select * into r from email_codes where user_id = p_user for update;
  if r.sent_at > now() - interval '1 minute' or (r.day = current_date and r.sent >= 10) then return null; end if;
  insert into email_codes values (p_user, sha256(convert_to(c || p_user, 'utf8')), now() + interval '10 minutes', 0, now(), current_date, 1)
  on conflict (user_id) do update set hash = excluded.hash, expires = excluded.expires, tries = 0, sent_at = now(), day = current_date,
    sent = case when email_codes.day = current_date then email_codes.sent + 1 else 1 end;
  return c;
end $$;
revoke all on function issue_code from public, anon, authenticated;
grant execute on function issue_code to service_role;

create or replace function check_code(p_code text) returns boolean language plpgsql security definer set search_path = public as $$
declare r email_codes;
begin
  update email_codes set tries = tries + 1 where user_id = auth.uid() returning * into r;
  if r.hash is null or r.tries > 5 or r.expires < now() or r.hash <> sha256(convert_to(p_code || auth.uid(), 'utf8')) then return false; end if;
  update email_codes set hash = null where user_id = auth.uid();
  insert into verified_sessions values (auth.jwt()->>'session_id', auth.uid(), now() + interval '12 hours')
  on conflict (session_id) do update set until = excluded.until;
  return true;
end $$;
revoke all on function check_code from public, anon;
grant execute on function check_code to authenticated;

create or replace function mfa_ok() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from verified_sessions where session_id = auth.jwt()->>'session_id' and user_id = auth.uid() and until > now()) $$;

-- migration5 still asked for an authenticator app (aal2), which email codes never give.
drop policy if exists aal2_add on items;
drop policy if exists aal2_edit on items;
drop policy if exists aal2_del on items;
create policy aal2_add on items as restrictive for insert to authenticated with check (mfa_ok());
create policy aal2_edit on items as restrictive for update to authenticated using (mfa_ok());
create policy aal2_del on items as restrictive for delete to authenticated using (mfa_ok());
drop policy if exists "owner uploads photos" on storage.objects;
create policy "owner uploads photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text and public.mfa_ok());

notify pgrst, 'reload schema';
