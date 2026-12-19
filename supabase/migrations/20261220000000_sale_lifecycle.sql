-- Close out the sale lifecycle. Safe to run multiple times.

-- Completing a transaction now marks the listing sold; it used to stay 'reserved'.
-- CREATE OR REPLACE keeps the existing execute revokes.
create or replace function confirm_transaction_completion(txn_id text, actor_user_id text)
returns text language plpgsql security invoker set search_path = public as $$
declare
  v_listing_id           text;
  v_seller_id            text;
  v_buyer_id             text;
  v_seller_confirmed_at  timestamptz;
  v_buyer_confirmed_at   timestamptz;
  v_status               text;
begin
  select listing_id, seller_id, buyer_id, seller_confirmed_at, buyer_confirmed_at, status
    into v_listing_id, v_seller_id, v_buyer_id, v_seller_confirmed_at, v_buyer_confirmed_at, v_status
    from transactions
    where id = txn_id
    for update;

  if not found then
    raise exception 'Transaction not found';
  end if;

  if actor_user_id <> v_seller_id and actor_user_id <> v_buyer_id then
    raise exception 'Only the buyer or seller can confirm this exchange';
  end if;

  if v_status = 'cancelled' then
    raise exception 'This transaction was cancelled';
  end if;

  if v_status = 'completed' then
    return 'completed';
  end if;

  if actor_user_id = v_seller_id and v_seller_confirmed_at is null then
    v_seller_confirmed_at := now();
  end if;
  if actor_user_id = v_buyer_id and v_buyer_confirmed_at is null then
    v_buyer_confirmed_at := now();
  end if;

  if v_seller_confirmed_at is not null and v_buyer_confirmed_at is not null then
    v_status := 'completed';
    update transactions
      set seller_confirmed_at = v_seller_confirmed_at,
          buyer_confirmed_at = v_buyer_confirmed_at,
          status = 'completed',
          completed_at = now(),
          updated_at = now()
      where id = txn_id;
    update listings set status = 'sold', updated_at = now() where id = v_listing_id;
  else
    update transactions
      set seller_confirmed_at = v_seller_confirmed_at,
          buyer_confirmed_at = v_buyer_confirmed_at,
          updated_at = now()
      where id = txn_id;
  end if;

  return v_status;
end;
$$;

-- Cancels an open sale. The row lock stops it racing the final confirmation.
-- The item goes back on sale only if no other open sale holds it.
create or replace function cancel_transaction(txn_id text, reason text)
returns void language plpgsql security invoker set search_path = public as $$
declare
  v_listing_id  text;
  v_status      text;
begin
  select listing_id, status into v_listing_id, v_status
    from transactions
    where id = txn_id
    for update;

  if not found then
    raise exception 'Transaction not found';
  end if;

  if v_status = 'completed' then
    raise exception 'This transaction is already completed';
  end if;

  if v_status = 'cancelled' then
    return;
  end if;

  update transactions
    set status = 'cancelled', cancelled_at = now(), cancellation_reason = reason, updated_at = now()
    where id = txn_id;

  update listings set status = 'available', updated_at = now()
    where id = v_listing_id
      and status = 'reserved'
      and not exists (
        select 1 from transactions
          where listing_id = v_listing_id and status not in ('completed', 'cancelled')
      );
end;
$$;

revoke execute on function cancel_transaction(text, text) from public;
revoke execute on function cancel_transaction(text, text) from anon;
revoke execute on function cancel_transaction(text, text) from authenticated;

-- Repair rows left behind before this migration.
-- A sale is only accepted on an 'available' listing, so an open one is stale if the
-- listing is available again or a newer sale exists for it.
update transactions t
  set status = 'cancelled', cancelled_at = now(), cancellation_reason = 'Listing was relisted', updated_at = now()
  where t.status not in ('completed', 'cancelled')
    and (exists (select 1 from listings l where l.id = t.listing_id and l.status = 'available')
      or exists (select 1 from transactions n where n.listing_id = t.listing_id and n.created_at > t.created_at));

-- Completed sales still showing 'reserved', only where the listing is untouched since.
update listings l
  set status = 'sold', updated_at = now()
  where l.status = 'reserved'
    and exists (select 1 from transactions t
      where t.listing_id = l.id and t.status = 'completed' and l.updated_at <= t.completed_at)
    and not exists (select 1 from transactions t
      where t.listing_id = l.id and t.status not in ('completed', 'cancelled'));
