import { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/primitives';
import { useCalendar, type NewCalendarEvent } from '@/hooks/useCalendar';
import { useSuppliers } from '@/hooks/useSuppliers';
import { KIND_LABEL, cn, errorMessage } from '@/lib/utils';
import type { CalendarEvent, CalendarEventKind } from '@/lib/database.types';

const KINDS: CalendarEventKind[] = ['levering', 'shift', 'taak', 'schoonmaak', 'afspraak'];

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
}

export function EventModal({
  open,
  onClose,
  defaultDate,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  defaultDate?: Date;
  editing?: CalendarEvent | null;
}) {
  const { addEvent, updateEvent, removeEvent } = useCalendar();
  const { suppliers } = useSuppliers();

  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<CalendarEventKind>('levering');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setTitle(editing.title);
      setKind(editing.kind);
      setStart(toLocalInput(editing.starts_at));
      setEnd(toLocalInput(editing.ends_at));
      setSupplierId(editing.linked_supplier_id ?? '');
      setNote(editing.note ?? '');
    } else {
      const base = defaultDate ?? new Date();
      base.setHours(9, 0, 0, 0);
      setTitle('');
      setKind('levering');
      setStart(toLocalInput(base.toISOString()));
      setEnd('');
      setSupplierId('');
      setNote('');
    }
    setErr(null);
  }, [open, editing, defaultDate]);

  async function submit() {
    if (!title.trim() || !start) {
      setErr('Geef minstens een titel en starttijd.');
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const payload: NewCalendarEvent = {
        title: title.trim(),
        kind,
        starts_at: new Date(start).toISOString(),
        ends_at: end ? new Date(end).toISOString() : null,
        linked_supplier_id: supplierId || null,
        note: note || null,
      };
      if (editing) await updateEvent(editing.id, payload);
      else await addEvent(payload);
      onClose();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Afspraak bewerken' : 'Nieuwe afspraak'}
      footer={
        <>
          {editing && (
            <Button
              variant="danger"
              size="lg"
              className="mr-auto"
              onClick={async () => {
                await removeEvent(editing.id);
                onClose();
              }}
            >
              Verwijderen
            </Button>
          )}
          <Button variant="ghost" size="lg" onClick={onClose}>
            Annuleren
          </Button>
          <Button size="lg" onClick={submit} disabled={busy}>
            {busy ? 'Bezig…' : 'Bewaren'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <Label>Type</Label>
          <div className="flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={cn(
                  'rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors',
                  kind === k
                    ? 'border-terracotta-400 bg-terracotta-500/20 text-terracotta-100'
                    : 'border-espresso-600/60 bg-espresso-800/40 text-sand-300',
                )}
              >
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <Label htmlFor="evt-title">Titel</Label>
          <Input
            id="evt-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="bv. Levering groothandel"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="evt-start">Start</Label>
            <Input
              id="evt-start"
              type="datetime-local"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="evt-end">Einde (optioneel)</Label>
            <Input
              id="evt-end"
              type="datetime-local"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </div>
        </div>

        {kind === 'levering' && (
          <div>
            <Label htmlFor="evt-supplier">Gekoppelde leverancier</Label>
            <select
              id="evt-supplier"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="h-12 w-full appearance-none rounded-xl border border-espresso-600/70 bg-espresso-900/70 px-4 text-sand-50"
            >
              <option value="">— Geen —</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <Label htmlFor="evt-note">Notitie</Label>
          <Input
            id="evt-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Extra info…"
          />
        </div>

        {err && <p className="rounded-lg bg-urgent/15 px-3 py-2 text-sm text-red-200">{err}</p>}
      </div>
    </Modal>
  );
}
