-- the 4000 byte limit from migration6 is too small for gallery links, categories and the shop story
alter table shops drop constraint if exists design_ok;
alter table shops add constraint design_ok check (jsonb_typeof(design) = 'object' and pg_column_size(design) < 20000
  and coalesce(design->>'hero' like 'https://%.supabase.co/storage/v1/object/public/photos/' || owner || '/%', true)
  and coalesce(design->>'aboutImage' like 'https://%.supabase.co/storage/v1/object/public/photos/' || owner || '/%', true));
