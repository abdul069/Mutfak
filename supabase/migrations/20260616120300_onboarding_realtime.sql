-- =============================================================================
-- MUTFAK — onboarding van nieuwe zaken + realtime configuratie
-- =============================================================================

-- -----------------------------------------------------------------------------
-- onboard_tenant(zaak, slug, naam, pin) — maakt een zaak + eigenaar-profiel
-- voor de net-geregistreerde auth-gebruiker. SECURITY DEFINER omdat de
-- profiles-insert-policy normaal een bestaande eigenaar vereist (kip-ei).
-- Faalt als de gebruiker al een profiel heeft.
-- -----------------------------------------------------------------------------
create or replace function onboard_tenant(
  p_company_name text,
  p_slug text,
  p_display_name text,
  p_pin text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_tenant uuid;
  v_pin_hash text;
begin
  if v_uid is null then
    raise exception 'Niet ingelogd' using errcode = '42501';
  end if;
  if exists (select 1 from profiles where id = v_uid) then
    raise exception 'Gebruiker hoort al bij een zaak';
  end if;
  if p_pin is not null and p_pin !~ '^[0-9]{4,6}$' then
    raise exception 'Pin moet 4 tot 6 cijfers zijn';
  end if;

  insert into tenants (name, slug)
  values (p_company_name, lower(p_slug))
  returning id into v_tenant;

  if p_pin is not null then
    v_pin_hash := crypt(p_pin, gen_salt('bf'));
  end if;

  insert into profiles (id, tenant_id, role, display_name, pin_hash)
  values (v_uid, v_tenant, 'eigenaar', p_display_name, v_pin_hash);

  return v_tenant;
end;
$$;

-- -----------------------------------------------------------------------------
-- invite_member(email, naam, rol, pin) — eigenaar/verantwoordelijke nodigt een
-- collega uit. In deze versie maken we een placeholder-profiel zodra de
-- auth-gebruiker bestaat; de echte uitnodiging (e-mail) verloopt via Supabase
-- Auth admin invite in een edge function. Hier: koppel bestaande auth-user.
-- -----------------------------------------------------------------------------
create or replace function link_member(
  p_user_id uuid,
  p_display_name text,
  p_role user_role default 'medewerker',
  p_pin text default null
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_tenant uuid := auth_tenant_id();
  v_pin_hash text;
begin
  if auth_role() <> 'eigenaar' then
    raise exception 'Enkel de eigenaar kan leden koppelen' using errcode = '42501';
  end if;
  if p_pin is not null then
    if p_pin !~ '^[0-9]{4,6}$' then
      raise exception 'Pin moet 4 tot 6 cijfers zijn';
    end if;
    v_pin_hash := crypt(p_pin, gen_salt('bf'));
  end if;

  insert into profiles (id, tenant_id, role, display_name, pin_hash)
  values (p_user_id, v_tenant, p_role, p_display_name, v_pin_hash)
  on conflict (id) do update
    set display_name = excluded.display_name,
        role = excluded.role,
        pin_hash = coalesce(excluded.pin_hash, profiles.pin_hash);
end;
$$;

-- -----------------------------------------------------------------------------
-- Realtime: publiceer de tabellen waarop de UI live moet bijwerken.
-- -----------------------------------------------------------------------------
alter publication supabase_realtime add table order_list_items;
alter publication supabase_realtime add table purchase_orders;
alter publication supabase_realtime add table purchase_order_lines;
alter publication supabase_realtime add table calendar_events;
alter publication supabase_realtime add table inventory_items;
