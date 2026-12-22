alter table shops add column video text check (video is null or video like 'https://%.supabase.co/storage/v1/object/public/videos/%');
alter table orders drop constraint orders_status_check;
update orders set status = case status when 'preparing' then 'confirmed' when 'done' then 'completed' else status end;
alter table orders add constraint orders_status_check check (status in ('new','confirmed','shipped','completed','cancelled'));
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
  values ('videos', 'videos', true, 15000000, array['video/mp4','video/webm']);
create policy "owner uploads videos" on storage.objects for insert to authenticated
  with check (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text and public.mfa_ok());
