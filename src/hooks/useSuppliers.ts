import { supabase } from '@/lib/supabase';
import { useAuth } from '@/auth/AuthProvider';
import { useRealtimeTable } from './useRealtimeTable';
import type { Supplier } from '@/lib/database.types';

export function useSuppliers() {
  const { tenant } = useAuth();
  const { rows, loading, error, refetch } = useRealtimeTable<Supplier>('suppliers', {
    orderBy: { column: 'name', ascending: true },
    filter: { active: 'true' },
  });

  async function addSupplier(input: {
    name: string;
    email?: string | null;
    phone?: string | null;
    notes?: string | null;
  }) {
    if (!tenant) throw new Error('Geen zaak geladen');
    const { data, error: err } = await supabase
      .from('suppliers')
      .insert({
        tenant_id: tenant.id,
        name: input.name.trim(),
        email: input.email ?? null,
        phone: input.phone ?? null,
        notes: input.notes ?? null,
      })
      .select()
      .single();
    if (err) throw err;
    return data as Supplier;
  }

  async function updateSupplier(id: string, patch: Partial<Supplier>) {
    const { error: err } = await supabase.from('suppliers').update(patch).eq('id', id);
    if (err) throw err;
  }

  async function deactivate(id: string) {
    const { error: err } = await supabase.from('suppliers').update({ active: false }).eq('id', id);
    if (err) throw err;
  }

  return { suppliers: rows, loading, error, refetch, addSupplier, updateSupplier, deactivate };
}
