/**
 * Handgeschreven Supabase types die het Postgres-schema spiegelen.
 * Genereer eventueel opnieuw met:
 *   supabase gen types typescript --local > src/lib/database.types.ts
 * (of via de Supabase MCP `generate_typescript_types`).
 */

export type UserRole = 'medewerker' | 'verantwoordelijke' | 'eigenaar';
export type OrderPriority = 'dringend' | 'deze_week' | 'kan_wachten';
export type OrderItemStatus = 'open' | 'goedgekeurd' | 'besteld' | 'geannuleerd';
export type PurchaseOrderStatus = 'concept' | 'verzonden' | 'bevestigd' | 'geannuleerd';
export type CalendarEventKind = 'shift' | 'taak' | 'levering' | 'schoonmaak' | 'afspraak';
export type CalendarProvider = 'google' | 'microsoft' | 'ical';
export type IntegrationStatus = 'actief' | 'fout' | 'gepauzeerd';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  order_seq: number;
  created_at: string;
}

export interface Profile {
  id: string;
  tenant_id: string;
  role: UserRole;
  display_name: string;
  pin_hash: string | null;
  active: boolean;
  created_at: string;
}

export interface Supplier {
  id: string;
  tenant_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  active: boolean;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  tenant_id: string;
  name: string;
  unit: string;
  category: string | null;
  default_supplier_id: string | null;
  active: boolean;
  created_at: string;
}

export interface OrderListItem {
  id: string;
  tenant_id: string;
  inventory_item_id: string | null;
  label: string;
  quantity: number;
  unit: string;
  priority: OrderPriority;
  status: OrderItemStatus;
  note: string | null;
  supplier_id: string | null;
  created_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
  purchase_order_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface PurchaseOrder {
  id: string;
  tenant_id: string;
  order_number: string;
  supplier_id: string | null;
  status: PurchaseOrderStatus;
  note: string | null;
  created_by: string | null;
  sent_at: string | null;
  sent_to_email: string | null;
  created_at: string;
}

export interface PurchaseOrderLine {
  id: string;
  tenant_id: string;
  purchase_order_id: string;
  label: string;
  quantity: number;
  unit: string;
  note: string | null;
}

export interface CalendarEvent {
  id: string;
  tenant_id: string;
  title: string;
  kind: CalendarEventKind;
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  location: string | null;
  note: string | null;
  rrule: string | null;
  linked_supplier_id: string | null;
  integration_id: string | null;
  external_uid: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CalendarIntegration {
  id: string;
  tenant_id: string;
  provider: CalendarProvider;
  display_name: string;
  access_token: string | null;
  refresh_token: string | null;
  token_expires_at: string | null;
  ical_url: string | null;
  external_calendar_id: string | null;
  direction: 'read' | 'read_write';
  status: IntegrationStatus;
  last_synced_at: string | null;
  last_error: string | null;
  created_at: string;
}
