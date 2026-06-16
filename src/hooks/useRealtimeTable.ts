import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/auth/AuthProvider';
import { errorMessage } from '@/lib/utils';

interface Options {
  /** Kolom om op te sorteren bij het initieel ophalen. */
  orderBy?: { column: string; ascending?: boolean };
  /** Extra gelijkheidsfilters (naast tenant_id, dat al door RLS afgedwongen is). */
  filter?: Record<string, string>;
  /** Of de hook actief moet zijn (bv. enkel als er een tenant is). */
  enabled?: boolean;
}

/**
 * Haalt rijen uit een tenant-tabel op en houdt ze live via Supabase realtime.
 * RLS zorgt dat enkel de eigen-zaak-rijen binnenkomen; we filteren bovendien
 * client-side op tenant_id zodat realtime-events van andere zaken (mochten ze
 * ooit binnenkomen) genegeerd worden.
 */
export function useRealtimeTable<T extends { id: string; tenant_id: string }>(
  table: string,
  { orderBy, filter, enabled = true }: Options = {},
) {
  const { tenant } = useAuth();
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const filterKey = JSON.stringify(filter ?? {});
  const rowsRef = useRef<T[]>([]);
  rowsRef.current = rows;

  const fetchRows = useCallback(async () => {
    if (!tenant || !enabled) return;
    setLoading(true);
    let query = supabase.from(table).select('*').eq('tenant_id', tenant.id);
    if (filter) {
      for (const [k, v] of Object.entries(filter)) query = query.eq(k, v);
    }
    if (orderBy) {
      query = query.order(orderBy.column, { ascending: orderBy.ascending ?? true });
    }
    const { data, error: err } = await query;
    if (err) setError(errorMessage(err));
    else {
      setRows((data ?? []) as T[]);
      setError(null);
    }
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, tenant?.id, filterKey, enabled]);

  useEffect(() => {
    void fetchRows();
  }, [fetchRows]);

  // Realtime-subscriptie op de tenant.
  useEffect(() => {
    if (!tenant || !enabled) return;
    const channel = supabase
      .channel(`rt:${table}:${tenant.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table, filter: `tenant_id=eq.${tenant.id}` },
        (payload) => {
          setRows((prev) => {
            if (payload.eventType === 'INSERT') {
              const row = payload.new as T;
              if (prev.some((r) => r.id === row.id)) return prev;
              return [...prev, row];
            }
            if (payload.eventType === 'UPDATE') {
              const row = payload.new as T;
              return prev.map((r) => (r.id === row.id ? row : r));
            }
            if (payload.eventType === 'DELETE') {
              const old = payload.old as { id: string };
              return prev.filter((r) => r.id !== old.id);
            }
            return prev;
          });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [table, tenant?.id, enabled, tenant]);

  return { rows, loading, error, refetch: fetchRows };
}
