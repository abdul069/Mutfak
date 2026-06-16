-- =============================================================================
-- MUTFAK — OPTIONELE demo-seed voor lokale ontwikkeling.
-- Dit is GEEN fundament: de app werkt volledig zonder deze data. Handig om
-- snel een gevulde zaak te zien. Draait enkel lokaal (supabase db reset).
-- =============================================================================
-- Let op: auth.users worden hier niet aangemaakt. Maak eerst een gebruiker via
-- de app (registreren) of Studio, en koppel die met onboard_tenant().
-- Onderstaande seed maakt een tenant met voorraad/leveranciers/planner zodat je
-- na het koppelen meteen data ziet. Pas het tenant-id aan na onboarding, of
-- gebruik de demo-zaak hieronder als referentie.

insert into tenants (id, name, slug, timezone)
values ('00000000-0000-0000-0000-0000000000aa', 'Demo Bistro', 'demo-bistro', 'Europe/Brussels')
on conflict (slug) do nothing;

insert into suppliers (tenant_id, name, email, phone)
values
  ('00000000-0000-0000-0000-0000000000aa', 'Groothandel Vandepitte', 'orders@vandepitte.example', '+32 50 00 00 00'),
  ('00000000-0000-0000-0000-0000000000aa', 'Versmarkt De Smet', 'verse@desmet.example', '+32 9 000 00 00')
on conflict do nothing;

insert into inventory_items (tenant_id, name, unit, category)
values
  ('00000000-0000-0000-0000-0000000000aa', 'Olijfolie extra vierge', 'fles', 'droogwaren'),
  ('00000000-0000-0000-0000-0000000000aa', 'Tomaten (krat)', 'krat', 'groenten'),
  ('00000000-0000-0000-0000-0000000000aa', 'Kippenfilet', 'kg', 'vlees'),
  ('00000000-0000-0000-0000-0000000000aa', 'Bloem T55', 'kg', 'droogwaren'),
  ('00000000-0000-0000-0000-0000000000aa', 'Keukenrol', 'pak', 'non-food')
on conflict do nothing;

insert into calendar_events (tenant_id, title, kind, starts_at, ends_at, rrule)
values
  ('00000000-0000-0000-0000-0000000000aa', 'Levering groothandel', 'levering',
   date_trunc('week', now()) + interval '1 day' + interval '8 hour',
   date_trunc('week', now()) + interval '1 day' + interval '9 hour',
   'FREQ=WEEKLY;BYDAY=MO'),
  ('00000000-0000-0000-0000-0000000000aa', 'Diepvries ontdooien + kuisen', 'schoonmaak',
   date_trunc('week', now()) + interval '3 day' + interval '15 hour', null, null)
on conflict do nothing;
