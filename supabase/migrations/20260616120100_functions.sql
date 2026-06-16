-- =============================================================================
-- MUTFAK — functies, triggers en RPC's
-- =============================================================================

-- -----------------------------------------------------------------------------
-- auth_tenant_id() — de tenant van de ingelogde gebruiker.
-- SECURITY DEFINER zodat RLS-policies dit kunnen aanroepen zonder recursie op
-- de profiles-policy zelf. STABLE want constant binnen één statement.
-- -----------------------------------------------------------------------------
create or replace function auth_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select tenant_id from profiles where id = auth.uid();
$$;

create or replace function auth_role()
returns user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from profiles where id = auth.uid();
$$;

-- Mag de huidige gebruiker goedkeuren / versturen?
create or replace function auth_can_approve()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role in ('verantwoordelijke', 'eigenaar') from profiles where id = auth.uid()),
    false
  );
$$;

-- -----------------------------------------------------------------------------
-- updated_at trigger
-- -----------------------------------------------------------------------------
create or replace function touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger order_list_touch
  before update on order_list_items
  for each row execute function touch_updated_at();

create trigger calendar_touch
  before update on calendar_events
  for each row execute function touch_updated_at();

-- -----------------------------------------------------------------------------
-- generate_order_number(tenant) — atomair oplopend bonnummer "JAAR-NNNN"
-- -----------------------------------------------------------------------------
create or replace function generate_order_number(p_tenant uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_seq integer;
begin
  update tenants
     set order_seq = order_seq + 1
   where id = p_tenant
  returning order_seq into v_seq;

  if v_seq is null then
    raise exception 'Onbekende tenant %', p_tenant;
  end if;

  return to_char(now(), 'YYYY') || '-' || lpad(v_seq::text, 4, '0');
end;
$$;

-- -----------------------------------------------------------------------------
-- approve_and_create_order(item_ids[], supplier, note)
-- Verantwoordelijke keurt geselecteerde open items goed en bundelt ze tot
-- één bestelbon (concept). Geeft de nieuwe purchase_order.id terug.
-- Alles binnen de tenant van de aanroeper; RLS + expliciete check.
-- -----------------------------------------------------------------------------
create or replace function approve_and_create_order(
  p_item_ids uuid[],
  p_supplier_id uuid default null,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tenant uuid := auth_tenant_id();
  v_po_id uuid;
  v_number text;
  v_count integer;
begin
  if not auth_can_approve() then
    raise exception 'Geen rechten om goed te keuren' using errcode = '42501';
  end if;

  -- Tel hoeveel van de gevraagde items echt open zijn in deze tenant.
  select count(*) into v_count
  from order_list_items
  where id = any(p_item_ids)
    and tenant_id = v_tenant
    and status = 'open';

  if v_count = 0 then
    raise exception 'Geen open items geselecteerd';
  end if;

  v_number := generate_order_number(v_tenant);

  insert into purchase_orders (tenant_id, order_number, supplier_id, status, note, created_by)
  values (v_tenant, v_number, p_supplier_id, 'concept', p_note, auth.uid())
  returning id into v_po_id;

  -- Kopieer items als regels (snapshot) op de bon.
  insert into purchase_order_lines (tenant_id, purchase_order_id, label, quantity, unit, note)
  select tenant_id, v_po_id, label, quantity, unit, note
  from order_list_items
  where id = any(p_item_ids) and tenant_id = v_tenant and status = 'open';

  -- Markeer items als goedgekeurd en koppel aan de bon.
  update order_list_items
     set status = 'goedgekeurd',
         approved_by = auth.uid(),
         approved_at = now(),
         purchase_order_id = v_po_id,
         supplier_id = coalesce(supplier_id, p_supplier_id)
   where id = any(p_item_ids) and tenant_id = v_tenant and status = 'open';

  insert into order_log (tenant_id, purchase_order_id, actor_id, action, detail)
  values (v_tenant, v_po_id, auth.uid(), 'aangemaakt',
          jsonb_build_object('order_number', v_number, 'regels', v_count));

  return v_po_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- mark_order_sent(po_id, to_email) — markeer bon als verzonden + log.
-- Wordt aangeroepen door de send-order edge function (na e-mail/PDF).
-- -----------------------------------------------------------------------------
create or replace function mark_order_sent(p_po_id uuid, p_to_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tenant uuid := auth_tenant_id();
begin
  if not auth_can_approve() then
    raise exception 'Geen rechten om te versturen' using errcode = '42501';
  end if;

  update purchase_orders
     set status = 'verzonden', sent_at = now(), sent_to_email = p_to_email
   where id = p_po_id and tenant_id = v_tenant;

  update order_list_items
     set status = 'besteld'
   where purchase_order_id = p_po_id and tenant_id = v_tenant;

  insert into order_log (tenant_id, purchase_order_id, actor_id, action, detail)
  values (v_tenant, p_po_id, auth.uid(), 'verzonden',
          jsonb_build_object('email', p_to_email));
end;
$$;

-- -----------------------------------------------------------------------------
-- Pincode-login op het wandscherm.
-- set_pin: verantwoordelijke/eigenaar zet een pin voor een profiel.
-- verify_pin: publiek aanroepbaar (anon) — geeft enkel terug of de pin klopt
-- voor een bekende slug+naam. De echte sessie wordt daarna via een
-- gedeeld kiosk-account / magic flow opgezet (zie docs); de hash lekt nooit.
-- -----------------------------------------------------------------------------
create or replace function set_pin(p_profile_id uuid, p_pin text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_tenant uuid := auth_tenant_id();
begin
  if not auth_can_approve() then
    raise exception 'Geen rechten' using errcode = '42501';
  end if;
  if p_pin !~ '^[0-9]{4,6}$' then
    raise exception 'Pin moet 4 tot 6 cijfers zijn';
  end if;

  update profiles
     set pin_hash = crypt(p_pin, gen_salt('bf'))
   where id = p_profile_id and tenant_id = v_tenant;
end;
$$;
