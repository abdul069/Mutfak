import { supabase } from '@/lib/supabase';
import { useAuth } from '@/auth/AuthProvider';
import { useRealtimeTable } from './useRealtimeTable';
import type { InventoryItem } from '@/lib/database.types';

export function useInventory() {
  const { tenant } = useAuth();
  const { rows, loading, error, refetch } = useRealtimeTable<InventoryItem>('inventory_items', {
    orderBy: { column: 'name', ascending: true },
    filter: { active: 'true' },
  });

  async function addInventoryItem(input: {
    name: string;
    unit: string;
    category?: string | null;
    default_supplier_id?: string | null;
  }) {
    if (!tenant) throw new Error('Geen zaak geladen');
    const { data, error: err } = await supabase
      .from('inventory_items')
      .insert({
        tenant_id: tenant.id,
        name: input.name.trim(),
        unit: input.unit,
        category: input.category ?? null,
        default_supplier_id: input.default_supplier_id ?? null,
      })
      .select()
      .single();
    if (err) throw err;
    return data as InventoryItem;
  }

  async function updateInventoryItem(id: string, patch: Partial<InventoryItem>) {
    const { error: err } = await supabase.from('inventory_items').update(patch).eq('id', id);
    if (err) throw err;
  }

  async function deactivate(id: string) {
    const { error: err } = await supabase
      .from('inventory_items')
      .update({ active: false })
      .eq('id', id);
    if (err) throw err;
  }

  return { items: rows, loading, error, refetch, addInventoryItem, updateInventoryItem, deactivate };
}
