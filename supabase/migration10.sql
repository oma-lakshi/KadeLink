-- stop anyone filling the database with a huge design blob
alter table shops add constraint design_size check (pg_column_size(design) < 300000) not valid;
