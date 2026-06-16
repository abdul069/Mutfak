import { supabase } from '@/lib/supabase';
import { useRealtimeTable } from './useRealtimeTable';
import type { PurchaseOrder, PurchaseOrderLine } from '@/lib/database.types';

export function useOrders() {
  const { rows, loading, error, refetch } = useRealtimeTable<PurchaseOrder>('purchase_orders', {
    orderBy: { column: 'created_at', ascending: false },
  });

  /** Haal de regels van één bestelbon op. */
  async function getLines(poId: string): Promise<PurchaseOrderLine[]> {
    const { data, error: err } = await supabase
      .from('purchase_order_lines')
      .select('*')
      .eq('purchase_order_id', poId);
    if (err) throw err;
    return (data ?? []) as PurchaseOrderLine[];
  }

  /** Markeer een bon als verzonden (na PDF/e-mail) via RPC. */
  async function markSent(poId: string, toEmail: string) {
    const { error: err } = await supabase.rpc('mark_order_sent', {
      p_po_id: poId,
      p_to_email: toEmail,
    });
    if (err) throw err;
  }

  async function setStatus(poId: string, status: PurchaseOrder['status']) {
    const { error: err } = await supabase
      .from('purchase_orders')
      .update({ status })
      .eq('id', poId);
    if (err) throw err;
  }

  return { orders: rows, loading, error, refetch, getLines, markSent, setStatus };
}
