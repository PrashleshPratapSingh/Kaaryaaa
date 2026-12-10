-- Migration 005: wallet debit must report insufficiency (docs/07 Batch B5).
-- deduct_user_balance v1 returned void and silently no-oped when balance was
-- too low, which would let a withdrawal row be created against an empty
-- wallet under race. New version returns whether a row was actually debited.
-- Run after 004 (or use updated schema.sql on fresh projects).

drop function if exists deduct_user_balance(text, int);

create function deduct_user_balance(user_id text, amount int)
returns boolean
language sql
as $$
  with upd as (
    update profiles
       set wallet_balance = wallet_balance - amount
     where clerk_id = user_id
       and wallet_balance >= amount
    returning clerk_id
  )
  select count(*) > 0 from upd;
$$;
