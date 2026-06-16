import { useMemo, useState } from 'react';
import {
  startOfWeek,
  addDays,
  addWeeks,
  isSameDay,
  format,
  parseISO,
  isToday,
} from 'date-fns';
import { nl } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Plus, Truck, Brush, ClipboardCheck, Users, CalendarDays } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/primitives';
import { EventModal } from '@/components/planner/EventModal';
import { useCalendar } from '@/hooks/useCalendar';
import { useCan } from '@/auth/AuthProvider';
import { cn } from '@/lib/utils';
import type { CalendarEvent, CalendarEventKind } from '@/lib/database.types';

const kindStyle: Record<CalendarEventKind, { ring: string; icon: typeof Truck; tone: string }> = {
  levering: { ring: 'border-l-terracotta-400', icon: Truck, tone: 'text-terracotta-300' },
  schoonmaak: { ring: 'border-l-info', icon: Brush, tone: 'text-sky-300' },
  taak: { ring: 'border-l-amber-400', icon: ClipboardCheck, tone: 'text-amber-300' },
  shift: { ring: 'border-l-success', icon: Users, tone: 'text-green-300' },
  afspraak: { ring: 'border-l-gold-400', icon: CalendarDays, tone: 'text-gold-300' },
};

export function PlannerPage() {
  const { events, loading } = useCalendar();
  const { canManage } = useCan();
  const [weekOffset, setWeekOffset] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [pickedDate, setPickedDate] = useState<Date | undefined>();

  const weekStart = useMemo(
    () => startOfWeek(addWeeks(new Date(), weekOffset), { weekStartsOn: 1 }),
    [weekOffset],
  );
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const day of days) map.set(day.toDateString(), []);
    for (const ev of events) {
      const d = parseISO(ev.starts_at);
      for (const day of days) {
        if (isSameDay(d, day)) {
          map.get(day.toDateString())!.push(ev);
          break;
        }
      }
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    }
    return map;
  }, [events, days]);

  function openNew(date?: Date) {
    if (!canManage) return;
    setEditing(null);
    setPickedDate(date);
    setModalOpen(true);
  }

  function openEdit(ev: CalendarEvent) {
    if (!canManage) return;
    setEditing(ev);
    setModalOpen(true);
  }

  return (
    <>
      <PageHeader
        title="Planner"
        subtitle={`Week van ${format(weekStart, 'd MMMM', { locale: nl })}`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="lg" onClick={() => setWeekOffset((w) => w - 1)} aria-label="Vorige week">
              <ChevronLeft size={22} />
            </Button>
            <Button variant="ghost" size="lg" onClick={() => setWeekOffset(0)}>
              Vandaag
            </Button>
            <Button variant="secondary" size="lg" onClick={() => setWeekOffset((w) => w + 1)} aria-label="Volgende week">
              <ChevronRight size={22} />
            </Button>
            {canManage && (
              <Button size="lg" onClick={() => openNew()}>
                <Plus size={22} /> Afspraak
              </Button>
            )}
          </div>
        }
      />

      <div className="px-4 py-6 md:px-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner className="h-10 w-10" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
            {days.map((day) => {
              const dayEvents = eventsByDay.get(day.toDateString()) ?? [];
              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    'flex min-h-[10rem] flex-col rounded-2xl border bg-espresso-800/50 p-3',
                    isToday(day) ? 'border-gold-400/50 shadow-glow' : 'border-espresso-600/50',
                  )}
                >
                  <button
                    onClick={() => openNew(day)}
                    className="mb-2 flex items-center justify-between rounded-lg px-1 py-1 text-left hover:bg-espresso-700/40"
                  >
                    <span>
                      <span className="block text-xs font-semibold uppercase tracking-wide text-sand-400">
                        {format(day, 'EEEE', { locale: nl })}
                      </span>
                      <span
                        className={cn(
                          'font-display text-2xl font-bold',
                          isToday(day) ? 'text-gold-300' : 'text-sand-100',
                        )}
                      >
                        {format(day, 'd')}
                      </span>
                    </span>
                    {canManage && <Plus size={16} className="text-sand-500" />}
                  </button>

                  <div className="space-y-2">
                    {dayEvents.map((ev) => {
                      const style = kindStyle[ev.kind];
                      const Icon = style.icon;
                      return (
                        <button
                          key={ev.id}
                          onClick={() => openEdit(ev)}
                          className={cn(
                            'flex w-full flex-col gap-0.5 rounded-lg border-l-4 bg-espresso-900/60 px-3 py-2 text-left transition-colors hover:bg-espresso-700/50',
                            style.ring,
                          )}
                        >
                          <span className="flex items-center gap-1.5 text-xs text-sand-400">
                            <Icon size={13} className={style.tone} />
                            {ev.all_day ? 'Hele dag' : format(parseISO(ev.starts_at), 'HH:mm')}
                          </span>
                          <span className="text-sm font-semibold leading-tight">{ev.title}</span>
                          {ev.rrule && (
                            <span className="text-[0.65rem] uppercase tracking-wide text-sand-500">
                              herhaalt
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <EventModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editing={editing}
        defaultDate={pickedDate}
      />
    </>
  );
}
