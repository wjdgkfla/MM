-- Who proposed the current meetup, so only the other person can confirm it.
alter table transactions add column if not exists meetup_proposed_by text references users(id) on delete set null;
