-- =============================================================================
-- MUTFAK — initieel datamodel (multi-tenant SaaS voor horeca-keukens)
-- =============================================================================
-- Strikte data-isolatie per zaak (tenant) wordt afgedwongen via RLS
-- (zie 20260616120200_rls_policies.sql). Deze migratie bevat enkel structuur.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- ENUMs
-- -----------------------------------------------------------------------------
create type user_role as enum ('medewerker', 'verantwoordelijke', 'eigenaar');
create type order_priority as enum ('dringend', 'deze_week', 'kan_wachten');
create type order_item_status as enum ('open', 'goedgekeurd', 'besteld', 'geannuleerd');
create type purchase_order_status as enum ('concept', 'verzonden', 'bevestigd', 'geannuleerd');
create type calendar_event_kind as enum ('shift', 'taak', 'levering', 'schoonmaak', 'afspraak');
create type calendar_provider as enum ('google', 'microsoft', 'ical');
create type integration_status as enum ('actief', 'fout', 'gepauzeerd');

-- -----------------------------------------------------------------------------
-- tenants — een horecazaak
-- -----------------------------------------------------------------------------
create table tenants (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  slug         text not null unique,
  timezone     text not null default 'Europe/Brussels',
  -- Oplopende teller voor bonnummers per zaak (zie generate_order_number()).
  order_seq    integer not null default 0,
  created_at   timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- profiles — koppelt auth.users aan een tenant + rol
-- 1 auth-user hoort (in deze versie) bij precies 1 zaak.
-- -----------------------------------------------------------------------------
create table profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  tenant_id     uuid not null references tenants(id) on delete cascade,
  role          user_role not null default 'medewerker',
  display_name  text not null,
  -- Pincode-login op het wandscherm (4-6 cijfers, gehasht opgeslagen).
  pin_hash      text,
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);
create index profiles_tenant_idx on profiles(tenant_id);

-- -----------------------------------------------------------------------------
-- suppliers — leveranciers per zaak
-- -----------------------------------------------------------------------------
create table suppliers (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references tenants(id) on delete cascade,
  name          text not null,
  email         text,
  phone         text,
  notes         text,
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);
create index suppliers_tenant_idx on suppliers(tenant_id);

-- -----------------------------------------------------------------------------
-- inventory_items — vooraf ingegeven voorraadlijst
-- -----------------------------------------------------------------------------
create table inventory_items (
  id                  uuid primary key default gen_random_uuid(),
  tenant_id           uuid not null references tenants(id) on delete cascade,
  name                text not null,
  unit                text not null default 'stuk',     -- kg, l, doos, stuk ...
  category            text,                              -- groenten, droogwaren ...
  default_supplier_id uuid references suppliers(id) on delete set null,
  active              boolean not null default true,
  created_at          timestamptz not null default now()
);
create index inventory_tenant_idx on inventory_items(tenant_id);
create unique index inventory_unique_name
  on inventory_items(tenant_id, lower(name)) where active;

-- -----------------------------------------------------------------------------
-- order_list_items — het whiteboard: wat is tekort
-- -----------------------------------------------------------------------------
create table order_list_items (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenants(id) on delete cascade,
  -- Ofwel gekoppeld aan een voorraaditem, ofwel vrije tekst (label).
  inventory_item_id uuid references inventory_items(id) on delete set null,
  label             text not null,
  quantity          numeric(10,2) not null default 1,
  unit              text not null default 'stuk',
  priority          order_priority not null default 'deze_week',
  status            order_item_status not null default 'open',
  note              text,
  supplier_id       uuid references suppliers(id) on delete set null,
  created_by        uuid references profiles(id) on delete set null,
  approved_by       uuid references profiles(id) on delete set null,
  approved_at       timestamptz,
  -- Wanneer besteld: naar welke bon ging dit item.
  purchase_order_id uuid,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index order_list_tenant_idx on order_list_items(tenant_id);
create index order_list_status_idx on order_list_items(tenant_id, status);

-- -----------------------------------------------------------------------------
-- purchase_orders — bestelbon (uniek bonnummer per zaak)
-- -----------------------------------------------------------------------------
create table purchase_orders (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references tenants(id) on delete cascade,
  order_number  text not null,                 -- bv. "2026-0007"
  supplier_id   uuid references suppliers(id) on delete set null,
  status        purchase_order_status not null default 'concept',
  note          text,
  created_by    uuid references profiles(id) on delete set null,
  sent_at       timestamptz,
  sent_to_email text,
  created_at    timestamptz not null default now(),
  unique (tenant_id, order_number)
);
create index po_tenant_idx on purchase_orders(tenant_id);

-- Late FK van order_list_items -> purchase_orders (na creatie van de tabel).
alter table order_list_items
  add constraint order_list_po_fk
  foreign key (purchase_order_id) references purchase_orders(id) on delete set null;

-- -----------------------------------------------------------------------------
-- purchase_order_lines — regels op een bestelbon (snapshot van het item)
-- -----------------------------------------------------------------------------
create table purchase_order_lines (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenants(id) on delete cascade,
  purchase_order_id uuid not null references purchase_orders(id) on delete cascade,
  label             text not null,
  quantity          numeric(10,2) not null default 1,
  unit              text not null default 'stuk',
  note              text
);
create index pol_po_idx on purchase_order_lines(purchase_order_id);
create index pol_tenant_idx on purchase_order_lines(tenant_id);

-- -----------------------------------------------------------------------------
-- calendar_events — interne planner (shiften, taken, leveringen, schoonmaak)
-- -----------------------------------------------------------------------------
create table calendar_events (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenants(id) on delete cascade,
  title             text not null,
  kind              calendar_event_kind not null default 'afspraak',
  starts_at         timestamptz not null,
  ends_at           timestamptz,
  all_day           boolean not null default false,
  location          text,
  note              text,
  -- iCal RRULE voor terugkerende afspraken (bv. "FREQ=WEEKLY;BYDAY=MO").
  rrule             text,
  -- Optionele koppeling: een levering die linkt naar de bestellijst.
  linked_supplier_id uuid references suppliers(id) on delete set null,
  -- Herkomst: lokaal of gesynchroniseerd vanuit een externe agenda.
  integration_id    uuid,
  external_uid      text,
  created_by        uuid references profiles(id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index cal_tenant_idx on calendar_events(tenant_id);
create index cal_range_idx on calendar_events(tenant_id, starts_at);

-- -----------------------------------------------------------------------------
-- calendar_integrations — externe agenda-koppelingen per zaak
-- -----------------------------------------------------------------------------
create table calendar_integrations (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       uuid not null references tenants(id) on delete cascade,
  provider        calendar_provider not null,
  display_name    text not null,
  -- Voor google/microsoft: OAuth tokens (server-side; nooit naar de client).
  access_token    text,
  refresh_token   text,
  token_expires_at timestamptz,
  -- Voor ical/caldav: de feed-URL.
  ical_url        text,
  -- Welke externe agenda binnen het account.
  external_calendar_id text,
  -- Schrijfrichting voorbereid: read (alleen inlezen) of read_write.
  direction       text not null default 'read',
  status          integration_status not null default 'actief',
  last_synced_at  timestamptz,
  last_error      text,
  created_at      timestamptz not null default now()
);
create index calint_tenant_idx on calendar_integrations(tenant_id);

alter table calendar_events
  add constraint calendar_integration_fk
  foreign key (integration_id) references calendar_integrations(id) on delete set null;

-- Eén externe afspraak (provider-uid) verschijnt maar één keer per integratie.
create unique index calendar_external_unique
  on calendar_events(integration_id, external_uid)
  where integration_id is not null and external_uid is not null;

-- -----------------------------------------------------------------------------
-- order_log — audit trail van verstuurde bonnen
-- -----------------------------------------------------------------------------
create table order_log (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenants(id) on delete cascade,
  purchase_order_id uuid references purchase_orders(id) on delete set null,
  actor_id          uuid references profiles(id) on delete set null,
  action            text not null,         -- 'aangemaakt', 'verzonden', ...
  detail            jsonb,
  created_at        timestamptz not null default now()
);
create index orderlog_tenant_idx on order_log(tenant_id);
