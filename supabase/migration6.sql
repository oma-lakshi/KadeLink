alter table shops add column design jsonb not null default '{}';
-- size cap, and photos must come from the owner's own storage folder
alter table shops add constraint design_ok check (jsonb_typeof(design) = 'object' and pg_column_size(design) < 4000
  and coalesce(design->>'hero' like 'https://%.supabase.co/storage/v1/object/public/photos/' || owner || '/%', true)
  and coalesce(design->>'aboutImage' like 'https://%.supabase.co/storage/v1/object/public/photos/' || owner || '/%', true));
-- least privilege: visitors can only read
revoke all on shops, items, orders, scans from anon;
grant select on shops, items to anon;
revoke truncate, references, trigger on shops, items, orders, scans from authenticated;
