-- Lets a deleted account that signs up again keep its ratings and the blocks against it.
alter table users add column if not exists deleted_email_hash text;
create index if not exists users_deleted_email_hash_idx on users (deleted_email_hash)
  where deleted_email_hash is not null;
