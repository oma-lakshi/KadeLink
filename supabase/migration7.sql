alter table shops add column page jsonb check (page is null or pg_column_size(page) < 60000);
