-- Request counters shared by every server instance.
create table if not exists rate_limits (
  key      text primary key,
  count    int not null,
  reset_at timestamptz not null
);
alter table rate_limits enable row level security;

create or replace function rate_limit_hit(p_key text, p_window_secs int)
returns table (hits int, reset_at timestamptz)
language sql
set search_path = public
as $$
  delete from rate_limits where rate_limits.reset_at < now() - interval '1 hour';
  insert into rate_limits as r (key, count, reset_at)
  values (p_key, 1, now() + make_interval(secs => p_window_secs))
  on conflict (key) do update set
    count    = case when r.reset_at < now() then 1 else r.count + 1 end,
    reset_at = case when r.reset_at < now() then excluded.reset_at else r.reset_at end
  returning r.count, r.reset_at;
$$;

revoke all on function rate_limit_hit(text, int) from public, anon, authenticated;
