import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/auth/AuthProvider';
import { errorMessage } from '@/lib/utils';
import type { CalendarIntegration, CalendarProvider } from '@/lib/database.types';

export function useIntegrations() {
  const { tenant } = useAuth();
  const [rows, setRows] = useState<CalendarIntegration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRows = useCallback(async () => {
    if (!tenant) return;
    setLoading(true);
    const { data, error: err } = await supabase
      .from('calendar_integrations')
      .select('*')
      .eq('tenant_id', tenant.id)
      .order('created_at', { ascending: true });
    if (err) setError(errorMessage(err));
    else setRows((data ?? []) as CalendarIntegration[]);
    setLoading(false);
  }, [tenant]);

  useEffect(() => {
    void fetchRows();
  }, [fetchRows]);

  /** Voeg een iCal/CalDAV-feed toe (read-only inlezen, eerste stap). */
  async function addIcalFeed(displayName: string, url: string) {
    if (!tenant) throw new Error('Geen zaak geladen');
    const { error: err } = await supabase.from('calendar_integrations').insert({
      tenant_id: tenant.id,
      provider: 'ical' as CalendarProvider,
      display_name: displayName.trim(),
      ical_url: url.trim(),
      direction: 'read',
      status: 'actief',
    });
    if (err) throw err;
    await fetchRows();
  }

  async function removeIntegration(id: string) {
    const { error: err } = await supabase.from('calendar_integrations').delete().eq('id', id);
    if (err) throw err;
    await fetchRows();
  }

  /** Trigger een sync via de edge function (leest externe feed in). */
  async function syncNow(id: string) {
    const { error: err } = await supabase.functions.invoke('calendar-sync', {
      body: { integration_id: id },
    });
    if (err) throw err;
    await fetchRows();
  }

  return { integrations: rows, loading, error, refetch: fetchRows, addIcalFeed, removeIntegration, syncNow };
}
