import { supabase } from '@/lib/supabase';
import { useAuth } from '@/auth/AuthProvider';
import { useRealtimeTable } from './useRealtimeTable';
import type { CalendarEvent, CalendarEventKind } from '@/lib/database.types';

export interface NewCalendarEvent {
  title: string;
  kind: CalendarEventKind;
  starts_at: string;
  ends_at?: string | null;
  all_day?: boolean;
  location?: string | null;
  note?: string | null;
  rrule?: string | null;
  linked_supplier_id?: string | null;
}

export function useCalendar() {
  const { tenant, profile } = useAuth();
  const { rows, loading, error, refetch } = useRealtimeTable<CalendarEvent>('calendar_events', {
    orderBy: { column: 'starts_at', ascending: true },
  });

  async function addEvent(input: NewCalendarEvent) {
    if (!tenant) throw new Error('Geen zaak geladen');
    const { data, error: err } = await supabase
      .from('calendar_events')
      .insert({
        tenant_id: tenant.id,
        title: input.title.trim(),
        kind: input.kind,
        starts_at: input.starts_at,
        ends_at: input.ends_at ?? null,
        all_day: input.all_day ?? false,
        location: input.location ?? null,
        note: input.note ?? null,
        rrule: input.rrule ?? null,
        linked_supplier_id: input.linked_supplier_id ?? null,
        created_by: profile?.id ?? null,
      })
      .select()
      .single();
    if (err) throw err;
    return data as CalendarEvent;
  }

  async function updateEvent(id: string, patch: Partial<CalendarEvent>) {
    const { error: err } = await supabase.from('calendar_events').update(patch).eq('id', id);
    if (err) throw err;
  }

  async function removeEvent(id: string) {
    const { error: err } = await supabase.from('calendar_events').delete().eq('id', id);
    if (err) throw err;
  }

  return { events: rows, loading, error, refetch, addEvent, updateEvent, removeEvent };
}
