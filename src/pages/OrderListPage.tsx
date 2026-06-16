import { useState } from 'react';
import { Plus, ClipboardList, CheckCircle2, X } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Spinner, EmptyState, Label } from '@/components/ui/primitives';
import { Modal } from '@/components/ui/Modal';
import { AddItemModal } from '@/components/order/AddItemModal';
import { OrderItemCard } from '@/components/order/OrderItemCard';
import { useOrderList } from '@/hooks/useOrderList';
import { useSuppliers } from '@/hooks/useSuppliers';
import { useAuth, useCan } from '@/auth/AuthProvider';
import { PRIORITY_LABEL, errorMessage } from '@/lib/utils';
import type { OrderPriority } from '@/lib/database.types';

const SECTIONS: OrderPriority[] = ['dringend', 'deze_week', 'kan_wachten'];

export function OrderListPage() {
  const { openItems, loading, error, removeItem, approveToOrder } = useOrderList();
  const { suppliers } = useSuppliers();
  const { profile } = useAuth();
  const { canApprove } = useCan();

  const [addOpen, setAddOpen] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [approveOpen, setApproveOpen] = useState(false);
  const [supplierId, setSupplierId] = useState<string>('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function confirmApproval() {
    setBusy(true);
    setErr(null);
    try {
      await approveToOrder([...selected], supplierId || null, note || undefined);
      setSelected(new Set());
      setSelectMode(false);
      setApproveOpen(false);
      setNote('');
      setSupplierId('');
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Bestellijst"
        subtitle={`${openItems.length} ${openItems.length === 1 ? 'item' : 'items'} tekort`}
        actions={
          <div className="flex items-center gap-2">
            {canApprove && openItems.length > 0 && (
              <Button
                variant={selectMode ? 'gold' : 'secondary'}
                size="lg"
                onClick={() => {
                  setSelectMode((s) => !s);
                  setSelected(new Set());
                }}
              >
                {selectMode ? <X size={22} /> : <CheckCircle2 size={22} />}
                {selectMode ? 'Stoppen' : 'Goedkeuren'}
              </Button>
            )}
            <Button size="lg" onClick={() => setAddOpen(true)}>
              <Plus size={24} /> Toevoegen
            </Button>
          </div>
        }
      />

      <div className="mx-auto max-w-4xl px-4 py-6 md:px-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner className="h-10 w-10" />
          </div>
        ) : error ? (
          <p className="rounded-xl bg-urgent/15 px-4 py-3 text-red-200">{error}</p>
        ) : openItems.length === 0 ? (
          <EmptyState
            icon={<ClipboardList size={56} />}
            title="De lijst is leeg"
            hint="Alles is op voorraad. Zet hier op wat er tekort is."
          />
        ) : (
          <div className="space-y-7">
            {SECTIONS.map((section) => {
              const items = openItems.filter((i) => i.priority === section);
              if (items.length === 0) return null;
              return (
                <section key={section}>
                  <h2 className="mb-3 flex items-center gap-2 px-1 text-sm font-bold uppercase tracking-widest text-sand-400">
                    <span
                      className={
                        section === 'dringend'
                          ? 'h-2.5 w-2.5 rounded-full bg-urgent'
                          : section === 'deze_week'
                            ? 'h-2.5 w-2.5 rounded-full bg-amber-400'
                            : 'h-2.5 w-2.5 rounded-full bg-sand-500'
                      }
                    />
                    {PRIORITY_LABEL[section]}
                    <span className="text-sand-600">· {items.length}</span>
                  </h2>
                  <div className="space-y-2.5">
                    {items.map((item) => (
                      <OrderItemCard
                        key={item.id}
                        item={item}
                        selectable={selectMode}
                        selected={selected.has(item.id)}
                        onToggle={() => toggle(item.id)}
                        canDelete={!selectMode && (canApprove || item.created_by === profile?.id)}
                        onDelete={() => void removeItem(item.id)}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Zwevende balk bij selectie */}
      {selectMode && selected.size > 0 && (
        <div className="fixed inset-x-0 bottom-20 z-40 flex justify-center px-4 md:bottom-6">
          <div className="surface-raised flex items-center gap-4 rounded-2xl px-5 py-3 shadow-raised">
            <span className="font-medium">{selected.size} geselecteerd</span>
            <Button variant="gold" size="lg" onClick={() => setApproveOpen(true)}>
              <CheckCircle2 size={22} /> Bestelbon maken
            </Button>
          </div>
        </div>
      )}

      <AddItemModal open={addOpen} onClose={() => setAddOpen(false)} />

      <Modal
        open={approveOpen}
        onClose={() => setApproveOpen(false)}
        title="Goedkeuren & bestelbon maken"
        footer={
          <>
            <Button variant="ghost" size="lg" onClick={() => setApproveOpen(false)}>
              Annuleren
            </Button>
            <Button variant="gold" size="lg" onClick={confirmApproval} disabled={busy}>
              {busy ? 'Bezig…' : `Bon maken (${selected.size})`}
            </Button>
          </>
        }
      >
        <p className="mb-4 text-sand-300">
          De {selected.size} geselecteerde items worden goedgekeurd en gebundeld tot één
          bestelbon met een uniek bonnummer.
        </p>
        <div className="space-y-4">
          <div>
            <Label htmlFor="supplier">Leverancier (optioneel)</Label>
            <select
              id="supplier"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="h-12 w-full appearance-none rounded-xl border border-espresso-600/70 bg-espresso-900/70 px-4 text-sand-50"
            >
              <option value="">— Kies later —</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="ponote">Opmerking voor de leverancier (optioneel)</Label>
            <textarea
              id="ponote"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="min-h-[4rem] w-full rounded-xl border border-espresso-600/70 bg-espresso-900/70 px-4 py-3 text-sand-50"
              placeholder="bv. Graag leveren voor 10u."
            />
          </div>
          {err && <p className="rounded-lg bg-urgent/15 px-3 py-2 text-sm text-red-200">{err}</p>}
        </div>
      </Modal>
    </>
  );
}
