import { useEffect, useState } from 'react';
import { FileText, Download, Send, Receipt } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Badge, Spinner, EmptyState, Label } from '@/components/ui/primitives';
import { Modal } from '@/components/ui/Modal';
import { useOrders } from '@/hooks/useOrders';
import { useSuppliers } from '@/hooks/useSuppliers';
import { useAuth } from '@/auth/AuthProvider';
import { supabase } from '@/lib/supabase';
import { downloadOrderPdf, orderPdfBase64 } from '@/lib/pdf';
import { fmtQty, errorMessage } from '@/lib/utils';
import type {
  PurchaseOrder,
  PurchaseOrderLine,
  PurchaseOrderStatus,
  Supplier,
} from '@/lib/database.types';

const statusTone: Record<PurchaseOrderStatus, 'neutral' | 'amber' | 'success' | 'urgent'> = {
  concept: 'amber',
  verzonden: 'success',
  bevestigd: 'success',
  geannuleerd: 'urgent',
};
const statusLabel: Record<PurchaseOrderStatus, string> = {
  concept: 'Concept',
  verzonden: 'Verzonden',
  bevestigd: 'Bevestigd',
  geannuleerd: 'Geannuleerd',
};

export function ApprovalPage() {
  const { orders, loading, getLines, markSent } = useOrders();
  const { suppliers } = useSuppliers();
  const { tenant } = useAuth();

  const [active, setActive] = useState<PurchaseOrder | null>(null);
  const [lines, setLines] = useState<PurchaseOrderLine[]>([]);
  const [linesLoading, setLinesLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sentInfo, setSentInfo] = useState<string | null>(null);

  const supplierFor = (po: PurchaseOrder): Supplier | null =>
    suppliers.find((s) => s.id === po.supplier_id) ?? null;

  useEffect(() => {
    if (!active) return;
    setLinesLoading(true);
    setSentInfo(null);
    setErr(null);
    setEmail(supplierFor(active)?.email ?? '');
    getLines(active.id)
      .then(setLines)
      .catch((e) => setErr(errorMessage(e)))
      .finally(() => setLinesLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id]);

  function pdfData(po: PurchaseOrder) {
    return {
      tenant: { name: tenant?.name ?? 'MUTFAK' },
      order: po,
      lines,
      supplier: supplierFor(po),
    };
  }

  async function sendOrder() {
    if (!active) return;
    setBusy(true);
    setErr(null);
    try {
      const base64 = await orderPdfBase64(pdfData(active));
      // Probeer verzending via de edge function (e-mail + PDF-bijlage).
      const { error: fnErr } = await supabase.functions.invoke('send-order', {
        body: {
          purchase_order_id: active.id,
          to_email: email,
          pdf_base64: base64,
        },
      });
      if (fnErr) {
        // Edge function niet beschikbaar? Markeer toch als verzonden + lokale PDF.
        await markSent(active.id, email);
        await downloadOrderPdf(pdfData(active));
        setSentInfo(
          'E-maildienst niet bereikbaar — bon gemarkeerd als verzonden en PDF gedownload om handmatig te versturen.',
        );
      } else {
        setSentInfo(`Bestelbon verzonden naar ${email}.`);
      }
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Bestelbonnen" subtitle="Goedgekeurde bestellingen en hun status" />

      <div className="mx-auto max-w-4xl px-4 py-6 md:px-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner className="h-10 w-10" />
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<Receipt size={56} />}
            title="Nog geen bestelbonnen"
            hint="Keur items goed op de bestellijst om een bon te maken."
          />
        ) : (
          <div className="space-y-3">
            {orders.map((po) => (
              <button
                key={po.id}
                onClick={() => setActive(po)}
                className="flex w-full items-center gap-4 rounded-2xl border border-espresso-600/50 bg-espresso-800/70 px-5 py-4 text-left shadow-card transition-colors hover:border-gold-400/40"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-espresso-900/70 text-terracotta-300">
                  <FileText size={24} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-bold">Bon {po.order_number}</p>
                  <p className="text-sm text-sand-400">
                    {supplierFor(po)?.name ?? 'Geen leverancier'} ·{' '}
                    {new Date(po.created_at).toLocaleDateString('nl-BE')}
                  </p>
                </div>
                <Badge tone={statusTone[po.status]}>{statusLabel[po.status]}</Badge>
              </button>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={!!active}
        onClose={() => setActive(null)}
        title={active ? `Bestelbon ${active.order_number}` : ''}
        size="lg"
        footer={
          active && (
            <>
              <Button variant="secondary" size="lg" onClick={() => downloadOrderPdf(pdfData(active))}>
                <Download size={20} /> PDF
              </Button>
              {active.status === 'concept' && (
                <Button size="lg" onClick={sendOrder} disabled={busy || !email}>
                  <Send size={20} /> {busy ? 'Versturen…' : 'Versturen'}
                </Button>
              )}
            </>
          )
        }
      >
        {active && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <Badge tone={statusTone[active.status]}>{statusLabel[active.status]}</Badge>
              <span className="text-sm text-sand-400">
                {supplierFor(active)?.name ?? 'Geen leverancier gekozen'}
              </span>
            </div>

            {linesLoading ? (
              <Spinner />
            ) : (
              <div className="overflow-hidden rounded-xl border border-espresso-600/50">
                {lines.map((l, i) => (
                  <div
                    key={l.id}
                    className={`flex items-center justify-between px-4 py-3 ${
                      i % 2 ? 'bg-espresso-800/40' : 'bg-espresso-900/30'
                    }`}
                  >
                    <span className="font-medium">{l.label}</span>
                    <span className="text-sand-300">
                      {fmtQty(l.quantity)} {l.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {active.status === 'concept' && (
              <div>
                <Label htmlFor="toemail">Versturen naar (e-mail leverancier)</Label>
                <input
                  id="toemail"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 w-full rounded-xl border border-espresso-600/70 bg-espresso-900/70 px-4 text-sand-50"
                  placeholder="leverancier@example.com"
                />
              </div>
            )}

            {active.sent_at && (
              <p className="text-sm text-sand-400">
                Verzonden op {new Date(active.sent_at).toLocaleString('nl-BE')}
                {active.sent_to_email ? ` naar ${active.sent_to_email}` : ''}.
              </p>
            )}
            {sentInfo && (
              <p className="rounded-lg bg-success/15 px-3 py-2 text-sm text-green-200">{sentInfo}</p>
            )}
            {err && <p className="rounded-lg bg-urgent/15 px-3 py-2 text-sm text-red-200">{err}</p>}
          </div>
        )}
      </Modal>
    </>
  );
}
