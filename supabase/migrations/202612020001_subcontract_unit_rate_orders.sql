-- NULL is a unit-rate item with no agreed quantity. Zero remains a limit.
begin;

alter table public.subcontract_work_items alter column contract_qty drop not null;
alter table public.subcontract_statement_rows alter column contract_qty_snapshot drop not null;

create or replace function sitedesk_private.subcontract_guard_row_budget()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_contract_qty numeric(18,3);
  v_opening_qty numeric(18,3);
  v_budget numeric(18,3);
  v_other numeric(18,3);
  v_first_period text;
  v_period text;
  v_status text;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.work_item_id::text, 0));
  select i.contract_qty, i.opening_qty, i.opening_before_period
    into v_contract_qty, v_opening_qty, v_first_period
    from public.subcontract_work_items i
    where i.id = new.work_item_id for share;
  if not found then raise exception 'Položka súpisu neexistuje'; end if;
  select s.period, s.status into v_period, v_status
    from public.subcontract_statements s where s.id = new.statement_id;
  if v_first_period is not null and v_period < v_first_period
    and coalesce(new.reviewed_quantity, new.quantity) > 0 then
    raise exception 'Položku možno vypĺňať až od mesiaca %. Staršie množstvá už prevzal hlavný zhotoviteľ.', v_first_period;
  end if;

  -- The earlier identity guard rejects client edits to the snapshot. Only the
  -- database refreshes the agreed limit while the statement is still a draft.
  if v_status = 'draft' then new.contract_qty_snapshot := v_contract_qty; end if;
  if v_contract_qty is null then return new; end if;

  v_budget := greatest(0, v_contract_qty - v_opening_qty);
  select coalesce(sum(coalesce(r.reviewed_quantity, r.quantity)), 0)
    into v_other from public.subcontract_statement_rows r
    where r.work_item_id = new.work_item_id and r.statement_id <> new.statement_id;
  if v_other + coalesce(new.reviewed_quantity, new.quantity) > v_budget then
    raise exception 'Položku nemožno prečerpať. Pred začiatkom portálu a v ostatných mesiacoch je už vykázané množstvo; dostupné je %.',
      v_budget - v_other;
  end if;
  return new;
end;
$$;

create or replace function sitedesk_private.subcontract_guard_submit_budget()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_item_id uuid; v_budget numeric(18,3); v_used numeric(18,3);
begin
  if old.status <> 'draft' or new.status <> 'submitted' then return new; end if;
  for v_item_id in
    select distinct r.work_item_id from public.subcontract_statement_rows r
    where r.statement_id = new.id order by r.work_item_id
  loop
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_item_id::text, 0));
    select case when i.contract_qty is not null then greatest(0, i.contract_qty - i.opening_qty) end
      into v_budget from public.subcontract_work_items i where i.id = v_item_id for share;
    if v_budget is null then continue; end if;
    select coalesce(sum(coalesce(r.reviewed_quantity, r.quantity)), 0)
      into v_used from public.subcontract_statement_rows r
      where r.work_item_id = v_item_id;
    if v_used > v_budget then
      raise exception 'Súpis nemožno odoslať. Po odpočítaní starších prác zostáva %, v portáli je vykázaných %.',
        v_budget, v_used;
    end if;
  end loop;
  return new;
end;
$$;

commit;
