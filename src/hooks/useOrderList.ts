import { useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/auth/AuthProvider';
import { useRealtimeTable } from './useRealtimeTable';
import { PRIORITY_ORDER } from '@/lib/utils';
import type { OrderListItem, OrderPriority } from '@/lib/database.types';

export interface NewOrderItem {
  label: string;
  quantity: number;
  unit: string;
  priority: OrderPriority;
  inventory_item_id?: string | null;
  note?: string | null;
}

export function useOrderList() {
  const { tenant, profile } = useAuth();
  const { rows, loading, error, refetch } = useRealtimeTable<OrderListItem>('order_list_items', {
    orderBy: { column: 'created_at', ascending: false },
  });

  // Actieve (open) lijst, gesorteerd op prioriteit en dan datum.
  const openItems = useMemo(
    () =>
      rows
        .filter((r) => r.status === 'open')
        .sort((a, b) => {
          const p = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
          if (p !== 0) return p;
          return a.created_at.localeCompare(b.created_at);
        }),
    [rows],
  );

  const approvedItems = useMemo(
    () => rows.filter((r) => r.status === 'goedgekeurd'),
    [rows],
  );

  async function addItem(item: NewOrderItem) {
    if (!tenant) throw new Error('Geen zaak geladen');
    const { error: err } = await supabase.from('order_list_items').insert({
      tenant_id: tenant.id,
      label: item.label.trim(),
      quantity: item.quantity,
      unit: item.unit,
      priority: item.priority,
      inventory_item_id: item.inventory_item_id ?? null,
      note: item.note ?? null,
      created_by: profile?.id ?? null,
    });
    if (err) throw err;
  }

  async function updateItem(id: string, patch: Partial<OrderListItem>) {
    const { error: err } = await supabase.from('order_list_items').update(patch).eq('id', id);
    if (err) throw err;
  }

  async function removeItem(id: string) {
    const { error: err } = await supabase.from('order_list_items').delete().eq('id', id);
    if (err) throw err;
  }

  /** Keur geselecteerde items goed en maak er een bestelbon van (RPC). */
  async function approveToOrder(itemIds: string[], supplierId?: string | null, note?: string) {
    const { data, error: err } = await supabase.rpc('approve_and_create_order', {
      p_item_ids: itemIds,
      p_supplier_id: supplierId ?? null,
      p_note: note ?? null,
    });
    if (err) throw err;
    return data as string; // purchase_order id
  }

  return {
    items: rows,
    openItems,
    approvedItems,
    loading,
    error,
    refetch,
    addItem,
    updateItem,
    removeItem,
    approveToOrder,
  };
}
