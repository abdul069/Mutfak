-- =============================================================================
-- MUTFAK — Row Level Security: strikte data-isolatie per zaak (tenant)
-- =============================================================================
-- Grondregel: een gebruiker ziet/wijzigt enkel rijen waarvan tenant_id gelijk
-- is aan auth_tenant_id(). Schrijfrechten verschillen per rol:
--   * medewerker        -> mag order_list_items toevoegen/bewerken
--   * verantwoordelijke -> mag bovendien goedkeuren, bonnen, leveranciers, planner
--   * eigenaar          -> volledige zaak (incl. gebruikers, integraties)
-- =============================================================================

alter table tenants                enable row level security;
alter table profiles               enable row level security;
alter table suppliers              enable row level security;
alter table inventory_items        enable row level security;
alter table order_list_items       enable row level security;
alter table purchase_orders        enable row level security;
alter table purchase_order_lines   enable row level security;
alter table calendar_events        enable row level security;
alter table calendar_integrations  enable row level security;
alter table order_log              enable row level security;

-- -----------------------------------------------------------------------------
-- tenants — lezen mag binnen eigen zaak; enkel eigenaar bewerkt.
-- -----------------------------------------------------------------------------
create policy tenants_select on tenants
  for select using (id = auth_tenant_id());
create policy tenants_update on tenants
  for update using (id = auth_tenant_id() and auth_role() = 'eigenaar');

-- -----------------------------------------------------------------------------
-- profiles — iedereen in de zaak ziet collega's; enkel eigenaar beheert.
-- (auth_tenant_id() is SECURITY DEFINER => geen recursie op deze policy.)
-- -----------------------------------------------------------------------------
create policy profiles_select on profiles
  for select using (tenant_id = auth_tenant_id());
create policy profiles_insert on profiles
  for insert with check (tenant_id = auth_tenant_id() and auth_role() = 'eigenaar');
create policy profiles_update on profiles
  for update using (tenant_id = auth_tenant_id() and (auth_role() = 'eigenaar' or id = auth.uid()));
create policy profiles_delete on profiles
  for delete using (tenant_id = auth_tenant_id() and auth_role() = 'eigenaar');

-- -----------------------------------------------------------------------------
-- suppliers — lezen door iedereen in de zaak; beheren door verantwoordelijke+.
-- -----------------------------------------------------------------------------
create policy suppliers_select on suppliers
  for select using (tenant_id = auth_tenant_id());
create policy suppliers_write on suppliers
  for all using (tenant_id = auth_tenant_id() and auth_can_approve())
  with check (tenant_id = auth_tenant_id() and auth_can_approve());

-- -----------------------------------------------------------------------------
-- inventory_items — lezen door iedereen; beheren door verantwoordelijke+.
-- (Medewerkers kunnen vrije-tekst-items wel als voorraad bewaren -> zie de
--  insert-policy hieronder die ook medewerkers toelaat in te voegen.)
-- -----------------------------------------------------------------------------
create policy inventory_select on inventory_items
  for select using (tenant_id = auth_tenant_id());
create policy inventory_insert on inventory_items
  for insert with check (tenant_id = auth_tenant_id());
create policy inventory_update on inventory_items
  for update using (tenant_id = auth_tenant_id() and auth_can_approve());
create policy inventory_delete on inventory_items
  for delete using (tenant_id = auth_tenant_id() and auth_can_approve());

-- -----------------------------------------------------------------------------
-- order_list_items — het whiteboard. Iedereen in de zaak mag toevoegen/bewerken.
-- Goedkeuren (status -> goedgekeurd/besteld) verloopt via RPC; directe updates
-- naar die statussen blokkeren we voor gewone medewerkers via een check.
-- -----------------------------------------------------------------------------
create policy orderlist_select on order_list_items
  for select using (tenant_id = auth_tenant_id());
create policy orderlist_insert on order_list_items
  for insert with check (tenant_id = auth_tenant_id());
create policy orderlist_update on order_list_items
  for update using (tenant_id = auth_tenant_id())
  with check (
    tenant_id = auth_tenant_id()
    -- Enkel approvers mogen iets uit 'open' halen; medewerkers bewerken open items.
    and (auth_can_approve() or status = 'open')
  );
create policy orderlist_delete on order_list_items
  for delete using (
    tenant_id = auth_tenant_id()
    and (auth_can_approve() or (status = 'open' and created_by = auth.uid()))
  );

-- -----------------------------------------------------------------------------
-- purchase_orders + lines — lezen door iedereen in de zaak; schrijven via RPC
-- (approve_and_create_order / mark_order_sent zijn SECURITY DEFINER). Directe
-- writes enkel door approvers, voor handmatige correcties.
-- -----------------------------------------------------------------------------
create policy po_select on purchase_orders
  for select using (tenant_id = auth_tenant_id());
create policy po_write on purchase_orders
  for all using (tenant_id = auth_tenant_id() and auth_can_approve())
  with check (tenant_id = auth_tenant_id() and auth_can_approve());

create policy pol_select on purchase_order_lines
  for select using (tenant_id = auth_tenant_id());
create policy pol_write on purchase_order_lines
  for all using (tenant_id = auth_tenant_id() and auth_can_approve())
  with check (tenant_id = auth_tenant_id() and auth_can_approve());

-- -----------------------------------------------------------------------------
-- calendar_events — lezen door iedereen; beheren door verantwoordelijke+.
-- -----------------------------------------------------------------------------
create policy cal_select on calendar_events
  for select using (tenant_id = auth_tenant_id());
create policy cal_write on calendar_events
  for all using (tenant_id = auth_tenant_id() and auth_can_approve())
  with check (tenant_id = auth_tenant_id() and auth_can_approve());

-- -----------------------------------------------------------------------------
-- calendar_integrations — gevoelig (tokens). Enkel eigenaar leest/beheert.
-- Tokens worden sowieso nooit naar de client gestuurd vanuit de app-laag.
-- -----------------------------------------------------------------------------
create policy calint_select on calendar_integrations
  for select using (tenant_id = auth_tenant_id() and auth_role() = 'eigenaar');
create policy calint_write on calendar_integrations
  for all using (tenant_id = auth_tenant_id() and auth_role() = 'eigenaar')
  with check (tenant_id = auth_tenant_id() and auth_role() = 'eigenaar');

-- -----------------------------------------------------------------------------
-- order_log — alleen lezen in de app; schrijven gebeurt via SECURITY DEFINER.
-- -----------------------------------------------------------------------------
create policy orderlog_select on order_log
  for select using (tenant_id = auth_tenant_id());
