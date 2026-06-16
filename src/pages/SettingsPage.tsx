import { useState } from 'react';
import {
  Truck,
  Users,
  CalendarClock,
  Plus,
  Trash2,
  RefreshCw,
  Mail,
  Phone,
  Link2,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card, Input, Label, Badge, Spinner, EmptyState } from '@/components/ui/primitives';
import { Modal } from '@/components/ui/Modal';
import { useSuppliers } from '@/hooks/useSuppliers';
import { useIntegrations } from '@/hooks/useIntegrations';
import { useRealtimeTable } from '@/hooks/useRealtimeTable';
import { useCan } from '@/auth/AuthProvider';
import { cn, errorMessage } from '@/lib/utils';
import type { Profile } from '@/lib/database.types';

type Tab = 'leveranciers' | 'team' | 'agenda';

export function SettingsPage() {
  const [tab, setTab] = useState<Tab>('leveranciers');
  const { isOwner } = useCan();

  return (
    <>
      <PageHeader title="Beheer" subtitle="Leveranciers, team en agenda-koppelingen" />
      <div className="mx-auto max-w-3xl px-4 py-6 md:px-8">
        <div className="mb-6 flex gap-2 overflow-x-auto rounded-2xl bg-espresso-900/60 p-1.5">
          {(
            [
              { id: 'leveranciers', label: 'Leveranciers', icon: Truck },
              { id: 'team', label: 'Team', icon: Users },
              { id: 'agenda', label: 'Agenda', icon: CalendarClock },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                'flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium transition-colors',
                tab === id ? 'bg-terracotta-500 text-white shadow-card' : 'text-sand-300',
              )}
            >
              <Icon size={18} /> {label}
            </button>
          ))}
        </div>

        {tab === 'leveranciers' && <SuppliersTab />}
        {tab === 'team' && <TeamTab />}
        {tab === 'agenda' && <AgendaTab isOwner={isOwner} />}
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
function SuppliersTab() {
  const { suppliers, loading, addSupplier, deactivate } = useSuppliers();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    if (!form.name.trim()) return setErr('Naam is verplicht.');
    setBusy(true);
    setErr(null);
    try {
      await addSupplier({ name: form.name, email: form.email || null, phone: form.phone || null });
      setForm({ name: '', email: '', phone: '' });
      setOpen(false);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setOpen(true)}>
          <Plus size={20} /> Leverancier
        </Button>
      </div>
      {loading ? (
        <Spinner />
      ) : suppliers.length === 0 ? (
        <EmptyState icon={<Truck size={48} />} title="Nog geen leveranciers" />
      ) : (
        <div className="space-y-2">
          {suppliers.map((s) => (
            <Card key={s.id} className="flex items-center gap-4 px-5 py-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{s.name}</p>
                <div className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-sand-400">
                  {s.email && (
                    <span className="flex items-center gap-1">
                      <Mail size={13} /> {s.email}
                    </span>
                  )}
                  {s.phone && (
                    <span className="flex items-center gap-1">
                      <Phone size={13} /> {s.phone}
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => void deactivate(s.id)}
                className="touch-target flex items-center justify-center rounded-lg text-sand-500 hover:text-urgent"
                aria-label="Verwijderen"
              >
                <Trash2 size={18} />
              </button>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Leverancier toevoegen"
        footer={
          <>
            <Button variant="ghost" size="lg" onClick={() => setOpen(false)}>
              Annuleren
            </Button>
            <Button size="lg" onClick={submit} disabled={busy}>
              {busy ? 'Bezig…' : 'Toevoegen'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="s-name">Naam</Label>
            <Input
              id="s-name"
              autoFocus
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="s-email">E-mail (voor bestelbonnen)</Label>
            <Input
              id="s-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="s-phone">Telefoon</Label>
            <Input
              id="s-phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          {err && <p className="rounded-lg bg-urgent/15 px-3 py-2 text-sm text-red-200">{err}</p>}
        </div>
      </Modal>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
function TeamTab() {
  const { rows, loading } = useRealtimeTable<Profile>('profiles', {
    orderBy: { column: 'created_at', ascending: true },
  });

  const roleTone = { eigenaar: 'gold', verantwoordelijke: 'amber', medewerker: 'neutral' } as const;

  return (
    <div>
      {loading ? (
        <Spinner />
      ) : (
        <div className="space-y-2">
          {rows.map((p) => (
            <Card key={p.id} className="flex items-center gap-4 px-5 py-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-espresso-700 font-display text-lg font-bold text-gold-300">
                {p.display_name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <p className="font-semibold">{p.display_name}</p>
                {p.pin_hash && <p className="text-xs text-sand-500">Pincode ingesteld</p>}
              </div>
              <Badge tone={roleTone[p.role]}>{p.role}</Badge>
            </Card>
          ))}
        </div>
      )}
      <p className="mt-5 rounded-xl border border-espresso-600/50 bg-espresso-800/40 px-4 py-3 text-sm text-sand-400">
        Nieuwe collega's registreren zelf met hun e-mail; de eigenaar koppelt ze daarna aan de zaak
        en kent een rol + pincode toe (zie README → gebruikersbeheer).
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
function AgendaTab({ isOwner }: { isOwner: boolean }) {
  const { integrations, loading, addIcalFeed, removeIntegration, syncNow } = useIntegrations();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!isOwner) {
    return (
      <EmptyState
        title="Alleen voor de eigenaar"
        hint="Agenda-koppelingen bevatten gevoelige toegangsgegevens en worden door de eigenaar beheerd."
      />
    );
  }

  async function submit() {
    if (!name.trim() || !url.trim()) return setErr('Naam en feed-URL zijn verplicht.');
    setBusy(true);
    setErr(null);
    try {
      await addIcalFeed(name, url);
      setName('');
      setUrl('');
      setOpen(false);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        <Button variant="secondary" disabled title="OAuth-configuratie vereist (zie README)">
          Google Agenda
        </Button>
        <Button variant="secondary" disabled title="OAuth-configuratie vereist (zie README)">
          Outlook / Microsoft
        </Button>
        <Button onClick={() => setOpen(true)}>
          <Plus size={18} /> iCal / CalDAV
        </Button>
      </div>

      {loading ? (
        <Spinner />
      ) : integrations.length === 0 ? (
        <EmptyState
          icon={<CalendarClock size={48} />}
          title="Geen externe agenda's gekoppeld"
          hint="Koppel een iCal-feed om leveringen en afspraken automatisch in te lezen. Google/Outlook via OAuth (zie README)."
        />
      ) : (
        <div className="space-y-2">
          {integrations.map((it) => (
            <Card key={it.id} className="flex items-center gap-4 px-5 py-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-espresso-700 text-gold-300">
                <Link2 size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{it.display_name}</p>
                <p className="truncate text-sm text-sand-400">
                  {it.provider.toUpperCase()} · {it.direction === 'read' ? 'inlezen' : 'lezen + schrijven'}
                  {it.last_synced_at
                    ? ` · laatst: ${new Date(it.last_synced_at).toLocaleString('nl-BE')}`
                    : ' · nog niet gesynchroniseerd'}
                </p>
                {it.last_error && <p className="text-xs text-red-300">{it.last_error}</p>}
              </div>
              <Badge tone={it.status === 'actief' ? 'success' : it.status === 'fout' ? 'urgent' : 'neutral'}>
                {it.status}
              </Badge>
              <button
                onClick={() => void syncNow(it.id)}
                className="touch-target flex items-center justify-center rounded-lg text-sand-400 hover:text-gold-300"
                aria-label="Nu synchroniseren"
              >
                <RefreshCw size={18} />
              </button>
              <button
                onClick={() => void removeIntegration(it.id)}
                className="touch-target flex items-center justify-center rounded-lg text-sand-500 hover:text-urgent"
                aria-label="Verwijderen"
              >
                <Trash2 size={18} />
              </button>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="iCal / CalDAV-feed koppelen"
        footer={
          <>
            <Button variant="ghost" size="lg" onClick={() => setOpen(false)}>
              Annuleren
            </Button>
            <Button size="lg" onClick={submit} disabled={busy}>
              {busy ? 'Bezig…' : 'Koppelen'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="ical-name">Naam</Label>
            <Input
              id="ical-name"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="bv. Leveringen groothandel"
            />
          </div>
          <div>
            <Label htmlFor="ical-url">Feed-URL (.ics)</Label>
            <Input
              id="ical-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://…/feed.ics"
            />
          </div>
          {err && <p className="rounded-lg bg-urgent/15 px-3 py-2 text-sm text-red-200">{err}</p>}
        </div>
      </Modal>
    </div>
  );
}
