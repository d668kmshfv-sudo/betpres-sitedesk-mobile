-- Read-only monthly owner statements for a supplier's own scope. The owner
-- workspace JSON is never exposed: only matching published item quantities
-- and amounts are returned after the scope membership check.
begin;

alter table public.subcontract_work_items
  add column item_number text not null default '',
  add column item_type text not null default 'K';

grant insert (item_number, item_type) on public.subcontract_work_items to authenticated;
grant update (item_number, item_type) on public.subcontract_work_items to authenticated;

create or replace function public.subcontract_owner_statement_history(p_scope_id uuid)
returns table(period text, work_item_id uuid, quantity numeric, amount numeric)
language sql stable security definer set search_path = '' as $$
  with permitted_scope as (
    select s.id, s.workspace_id, s.project_id, s.company_id
    from public.subcontract_scopes s
    where s.id = p_scope_id
      and sitedesk_private.subcontract_can_read(s.id)
  ), raw_rows as (
    select statement->>'period' as period,
      published.id as work_item_id,
      replace(regexp_replace(coalesce(item->>'currentQty', ''), '[[:space:]]', '', 'g'), ',', '.') as qty_text,
      replace(regexp_replace(coalesce(item->>'unitPrice', ''), '[[:space:]]', '', 'g'), ',', '.') as price_text
    from permitted_scope scope
    join public.sitedesk_workspaces workspace on workspace.id = scope.workspace_id
    cross join lateral jsonb_array_elements(coalesce(workspace.data->'workStatements', '[]'::jsonb)) statement
    cross join lateral jsonb_array_elements(coalesce(statement->'items', '[]'::jsonb)) item
    join public.subcontract_work_items published
      on published.scope_id = scope.id
      and published.source_item_id = coalesce(nullif(item->>'budgetItemId', ''), nullif(item->>'id', ''))
    where statement->>'projectId' = scope.project_id
      and statement->>'companyId' = scope.company_id
      and statement->>'period' ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
      and (published.opening_before_period is null
        or statement->>'period' < published.opening_before_period)
      and coalesce(upper(item->>'type'), '') <> 'D'
      and not exists (
        select 1 from public.subcontract_statements supplier_statement
        join public.subcontract_statement_rows supplier_row
          on supplier_row.statement_id = supplier_statement.id
        where supplier_statement.scope_id = scope.id
          and supplier_statement.period = statement->>'period'
          and coalesce(supplier_row.reviewed_quantity, supplier_row.quantity) > 0
      )
  ), parsed as (
    select raw_rows.period, raw_rows.work_item_id,
      case when qty_text ~ '^-?[0-9]+([.][0-9]+)?$' then qty_text::numeric else 0 end as qty,
      case when price_text ~ '^-?[0-9]+([.][0-9]+)?$' then price_text::numeric else 0 end as price
    from raw_rows
  )
  select parsed.period, parsed.work_item_id,
    round(sum(parsed.qty), 3) as quantity,
    round(sum(round(parsed.qty * parsed.price, 2)), 2) as amount
  from parsed
  where parsed.qty <> 0
  group by parsed.period, parsed.work_item_id
  order by parsed.period, parsed.work_item_id;
$$;

revoke all on function public.subcontract_owner_statement_history(uuid) from public, anon;
grant execute on function public.subcontract_owner_statement_history(uuid) to authenticated;

-- Repair the old opening snapshot only where a supplier has not submitted any
-- quantity. The previous text-based matching duplicated contract items with
-- the same label. Identity matching mirrors the read-only history above.
-- The existing audit trigger records each old and new value.
alter table public.subcontract_work_items disable trigger subcontract_work_item_guard;
with raw as (
  select published.id as item_id, statement->>'period' as period,
    coalesce(item->>'pc', '') as item_number,
    coalesce(nullif(item->>'type', ''), 'K') as item_type,
    replace(regexp_replace(coalesce(item->>'currentQty', ''), '[[:space:]]', '', 'g'), ',', '.') as qty_text,
    replace(regexp_replace(coalesce(item->>'unitPrice', ''), '[[:space:]]', '', 'g'), ',', '.') as price_text
  from public.subcontract_scopes scope
  join public.sitedesk_workspaces workspace on workspace.id = scope.workspace_id
  cross join lateral jsonb_array_elements(coalesce(workspace.data->'workStatements', '[]'::jsonb)) statement
  cross join lateral jsonb_array_elements(coalesce(statement->'items', '[]'::jsonb)) item
  join public.subcontract_work_items published
    on published.scope_id = scope.id
    and published.source_item_id = coalesce(nullif(item->>'budgetItemId', ''), nullif(item->>'id', ''))
  where statement->>'projectId' = scope.project_id
    and statement->>'companyId' = scope.company_id
    and statement->>'period' < published.opening_before_period
    and coalesce(upper(item->>'type'), '') <> 'D'
    and not exists (
      select 1 from public.subcontract_statements supplier_statement
      join public.subcontract_statement_rows supplier_row
        on supplier_row.statement_id = supplier_statement.id
      where supplier_statement.scope_id = scope.id
    )
), parsed as (
  select raw.*,
    case when qty_text ~ '^-?[0-9]+([.][0-9]+)?$' then qty_text::numeric else 0 end as qty,
    case when price_text ~ '^-?[0-9]+([.][0-9]+)?$' then price_text::numeric else 0 end as price
  from raw
), totals as (
  select item_id, round(sum(qty), 3) as qty,
    round(sum(round(qty * price, 2)), 2) as amount
  from parsed group by item_id
), latest as (
  select distinct on (item_id) item_id, item_number, item_type
  from parsed order by item_id, period desc
)
update public.subcontract_work_items published
set opening_qty = greatest(0, totals.qty),
    opening_amount = greatest(0, totals.amount),
    item_number = latest.item_number,
    item_type = latest.item_type
from totals join latest on latest.item_id = totals.item_id
where published.id = totals.item_id
  and (published.opening_qty, published.opening_amount,
       published.item_number, published.item_type)
      is distinct from
      (greatest(0, totals.qty), greatest(0, totals.amount),
       latest.item_number, latest.item_type);
alter table public.subcontract_work_items enable trigger subcontract_work_item_guard;

select pg_catalog.pg_notify('pgrst', 'reload schema');
commit;
