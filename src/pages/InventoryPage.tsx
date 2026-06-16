import { useMemo, useState } from 'react';
import { Plus, Boxes, Search, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Spinner, EmptyState, Input, Label, Badge } from '@/components/ui/primitives';
import { Modal } from '@/components/ui/Modal';
import { useInventory } from '@/hooks/useInventory';
import { useCan } from '@/auth/AuthProvider';
import { errorMessage } from '@/lib/utils';

const UNITS = ['stuk', 'kg', 'l', 'doos', 'krat', 'fles', 'pak', 'zak'];

export function InventoryPage() {
  const { items, loading, addInventoryItem, deactivate } = useInventory();
  const { canManage } = useCan();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('stuk');
  const [category, setCategory] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? items.filter((i) => i.name.toLowerCase().includes(q)) : items;
  }, [items, search]);

  const byCategory = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const item of filtered) {
      const key = item.category || 'Overig';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  async function submit() {
    if (!name.trim()) {
      setErr('Geef een naam in.');
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      await addInventoryItem({ name, unit, category: category || null });
      setName('');
      setCategory('');
      setUnit('stuk');
      setOpen(false);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Voorraad"
        subtitle={`${items.length} artikelen`}
        actions={
          canManage && (
            <Button size="lg" onClick={() => setOpen(true)}>
              <Plus size={22} /> Artikel
            </Button>
          )
        }
      />

      <div className="mx-auto max-w-3xl px-4 py-6 md:px-8">
        <div className="relative mb-5">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-sand-500" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Zoek artikel…"
            className="pl-12"
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner className="h-10 w-10" />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Boxes size={56} />}
            title="Nog geen voorraadlijst"
            hint="Voeg de artikelen toe die je vaak bestelt, zodat het keukenpersoneel ze snel kan aantikken."
          />
        ) : (
          <div className="space-y-6">
            {byCategory.map(([cat, list]) => (
              <section key={cat}>
                <h2 className="mb-2 px-1 text-sm font-bold uppercase tracking-widest text-sand-400">
                  {cat}
                </h2>
                <div className="overflow-hidden rounded-2xl border border-espresso-600/50">
                  {list.map((item, i) => (
                    <div
                      key={item.id}
                      className={`flex items-center gap-3 px-4 py-3.5 ${
                        i % 2 ? 'bg-espresso-800/40' : 'bg-espresso-900/30'
                      }`}
                    >
                      <span className="flex-1 font-medium">{item.name}</span>
                      <Badge tone="neutral">{item.unit}</Badge>
                      {canManage && (
                        <button
                          onClick={() => void deactivate(item.id)}
                          className="touch-target flex items-center justify-center rounded-lg text-sand-500 hover:text-urgent"
                          aria-label="Verwijderen"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Voorraadartikel toevoegen"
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
            <Label htmlFor="inv-name">Naam</Label>
            <Input
              id="inv-name"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="bv. Olijfolie extra vierge"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="inv-unit">Eenheid</Label>
              <select
                id="inv-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="h-12 w-full appearance-none rounded-xl border border-espresso-600/70 bg-espresso-900/70 px-4 text-sand-50"
              >
                {UNITS.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="inv-cat">Categorie</Label>
              <Input
                id="inv-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="bv. droogwaren"
              />
            </div>
          </div>
          {err && <p className="rounded-lg bg-urgent/15 px-3 py-2 text-sm text-red-200">{err}</p>}
        </div>
      </Modal>
    </>
  );
}
