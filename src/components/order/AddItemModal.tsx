import { useMemo, useState } from 'react';
import { Search, Plus, Type } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/primitives';
import { useInventory } from '@/hooks/useInventory';
import { useOrderList, type NewOrderItem } from '@/hooks/useOrderList';
import { PRIORITY_LABEL, cn, errorMessage } from '@/lib/utils';
import type { InventoryItem, OrderPriority } from '@/lib/database.types';

const PRIORITIES: OrderPriority[] = ['dringend', 'deze_week', 'kan_wachten'];
const UNITS = ['stuk', 'kg', 'l', 'doos', 'krat', 'fles', 'pak', 'zak'];

export function AddItemModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items: inventory, addInventoryItem } = useInventory();
  const { addItem } = useOrderList();

  const [tab, setTab] = useState<'lijst' | 'vrij'>('lijst');
  const [search, setSearch] = useState('');
  const [label, setLabel] = useState('');
  const [unit, setUnit] = useState('stuk');
  const [quantity, setQuantity] = useState(1);
  const [priority, setPriority] = useState<OrderPriority>('deze_week');
  const [inventoryId, setInventoryId] = useState<string | null>(null);
  const [saveToInventory, setSaveToInventory] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? inventory.filter((i) => i.name.toLowerCase().includes(q))
      : inventory;
  }, [inventory, search]);

  function reset() {
    setLabel('');
    setUnit('stuk');
    setQuantity(1);
    setPriority('deze_week');
    setInventoryId(null);
    setSaveToInventory(false);
    setSearch('');
    setErr(null);
    setTab('lijst');
  }

  function pickInventory(item: InventoryItem) {
    setInventoryId(item.id);
    setLabel(item.name);
    setUnit(item.unit);
    setTab('vrij'); // ga naar de detail-stap (aantal + prioriteit)
  }

  async function submit() {
    if (!label.trim()) {
      setErr('Geef een omschrijving in.');
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      let invId = inventoryId;
      // Vrije-tekst item optioneel als nieuw voorraaditem bewaren.
      if (!invId && saveToInventory) {
        const created = await addInventoryItem({ name: label.trim(), unit });
        invId = created.id;
      }
      const payload: NewOrderItem = {
        label: label.trim(),
        quantity: Number(quantity) || 1,
        unit,
        priority,
        inventory_item_id: invId,
      };
      await addItem(payload);
      reset();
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
      onClose={() => {
        reset();
        onClose();
      }}
      title="Item toevoegen"
      size="md"
      footer={
        <>
          <Button variant="ghost" size="lg" onClick={() => { reset(); onClose(); }}>
            Annuleren
          </Button>
          <Button size="lg" onClick={submit} disabled={busy}>
            {busy ? 'Bezig…' : 'Op de lijst zetten'}
          </Button>
        </>
      }
    >
      {/* Tabs: kies uit voorraad of vrije tekst */}
      <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-espresso-900/60 p-1.5">
        <button
          onClick={() => setTab('lijst')}
          className={cn(
            'flex items-center justify-center gap-2 rounded-xl py-3 text-base font-medium transition-colors',
            tab === 'lijst' ? 'bg-terracotta-500 text-white shadow-card' : 'text-sand-300',
          )}
        >
          <Search size={20} /> Uit voorraad
        </button>
        <button
          onClick={() => { setTab('vrij'); setInventoryId(null); }}
          className={cn(
            'flex items-center justify-center gap-2 rounded-xl py-3 text-base font-medium transition-colors',
            tab === 'vrij' ? 'bg-terracotta-500 text-white shadow-card' : 'text-sand-300',
          )}
        >
          <Type size={20} /> Vrije tekst
        </button>
      </div>

      {tab === 'lijst' ? (
        <div>
          <Input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Zoek in de voorraadlijst…"
            className="mb-3"
          />
          <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
            {filtered.length === 0 && (
              <p className="py-8 text-center text-sand-500">
                Niets gevonden. Gebruik “Vrije tekst”.
              </p>
            )}
            {filtered.map((item) => (
              <button
                key={item.id}
                onClick={() => pickInventory(item)}
                className="flex w-full items-center justify-between rounded-xl border border-espresso-600/60 bg-espresso-800/60 px-4 py-3.5 text-left transition-colors hover:border-gold-400/40 hover:bg-espresso-700/60 touch-target"
              >
                <span className="text-kiosk-sm font-medium">{item.name}</span>
                <span className="flex items-center gap-2 text-sm text-sand-400">
                  {item.category && <span>{item.category}</span>}
                  <span className="rounded-md bg-espresso-700 px-2 py-0.5">{item.unit}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <Label htmlFor="label">Wat is er nodig?</Label>
            <Input
              id="label"
              autoFocus
              value={label}
              onChange={(e) => { setLabel(e.target.value); setInventoryId(null); }}
              placeholder="bv. Verse basilicum"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="qty">Aantal</Label>
              <div className="flex items-stretch gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  className="w-14 shrink-0 px-0 text-2xl"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  −
                </Button>
                <Input
                  id="qty"
                  inputMode="decimal"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value.replace(',', '.')) || 0)}
                  className="text-center text-lg"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  className="w-14 shrink-0 px-0 text-2xl"
                  onClick={() => setQuantity((q) => q + 1)}
                >
                  +
                </Button>
              </div>
            </div>
            <div>
              <Label htmlFor="unit">Eenheid</Label>
              <select
                id="unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="h-12 w-full appearance-none rounded-xl border border-espresso-600/70 bg-espresso-900/70 px-4 text-sand-50"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <Label>Prioriteit</Label>
            <div className="grid grid-cols-3 gap-2">
              {PRIORITIES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={cn(
                    'rounded-xl border py-3 text-sm font-semibold transition-colors',
                    priority === p
                      ? p === 'dringend'
                        ? 'border-urgent bg-urgent/20 text-red-100'
                        : p === 'deze_week'
                          ? 'border-amber-400 bg-amber-400/20 text-amber-100'
                          : 'border-sand-500 bg-sand-500/15 text-sand-100'
                      : 'border-espresso-600/60 bg-espresso-800/40 text-sand-300',
                  )}
                >
                  {PRIORITY_LABEL[p]}
                </button>
              ))}
            </div>
          </div>

          {!inventoryId && (
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-espresso-600/60 bg-espresso-800/40 px-4 py-3">
              <input
                type="checkbox"
                checked={saveToInventory}
                onChange={(e) => setSaveToInventory(e.target.checked)}
                className="h-5 w-5 accent-terracotta-500"
              />
              <span className="flex items-center gap-2 text-sm text-sand-200">
                <Plus size={16} /> Ook bewaren in de voorraadlijst
              </span>
            </label>
          )}

          {err && <p className="rounded-lg bg-urgent/15 px-3 py-2 text-sm text-red-200">{err}</p>}
        </div>
      )}
    </Modal>
  );
}
