alter table shops add column email text check (email is null or email = '' or (char_length(email) <= 120 and email ~ '^[^@ ]+@[^@ ]+\.[^@ ]+$'));
alter table items add column image text check (image is null or image like 'https://%.supabase.co/storage/v1/object/public/photos/%');
-- products and photos need the 6-digit code, always
create policy aal2_add on items as restrictive for insert to authenticated with check (auth.jwt()->>'aal' = 'aal2');
create policy aal2_edit on items as restrictive for update to authenticated using (auth.jwt()->>'aal' = 'aal2');
create policy aal2_del on items as restrictive for delete to authenticated using (auth.jwt()->>'aal' = 'aal2');
create function cap_items() returns trigger language plpgsql as $$
begin if (select count(*) from items where shop_id = new.shop_id) >= 200 then raise exception 'item limit'; end if; return new; end $$;
create trigger cap_items before insert on items for each row execute function cap_items();
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values ('photos','photos',true,5242880,array['image/jpeg','image/png','image/webp']);
create policy "owner uploads photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text and auth.jwt()->>'aal' = 'aal2');
