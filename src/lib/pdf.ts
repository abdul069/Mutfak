import type { jsPDF as JsPDF } from 'jspdf';
import type { PurchaseOrder, PurchaseOrderLine, Supplier, Tenant } from './database.types';
import { fmtQty } from './utils';

interface BonData {
  tenant: Pick<Tenant, 'name'>;
  order: PurchaseOrder;
  lines: PurchaseOrderLine[];
  supplier: Supplier | null;
}

// Designsysteem-kleuren in PDF (espresso / terracotta / goud).
const ESPRESSO = '#241811';
const TERRACOTTA = '#b0512c';
const SAND = '#8f6f55';

/** Bouw een nette A4-bestelbon als jsPDF-document. jsPDF wordt lazy geladen. */
async function buildOrderPdf({ tenant, order, lines, supplier }: BonData): Promise<JsPDF> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 16;
  let y = 20;

  // Kopbalk
  doc.setFillColor(ESPRESSO);
  doc.rect(0, 0, pageW, 4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(ESPRESSO);
  doc.text(tenant.name, margin, y);

  doc.setFontSize(11);
  doc.setTextColor(TERRACOTTA);
  doc.text('BESTELBON', pageW - margin, y, { align: 'right' });

  y += 8;
  doc.setDrawColor(SAND);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageW - margin, y);

  // Meta
  y += 10;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor('#333333');
  const created = new Date(order.created_at).toLocaleDateString('nl-BE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  doc.text(`Bonnummer: ${order.order_number}`, margin, y);
  doc.text(`Datum: ${created}`, margin, y + 6);

  if (supplier) {
    const rx = pageW - margin;
    doc.setFont('helvetica', 'bold');
    doc.text('Leverancier', rx, y, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.text(supplier.name, rx, y + 6, { align: 'right' });
    if (supplier.email) doc.text(supplier.email, rx, y + 11, { align: 'right' });
  }

  // Tabelkop
  y += 22;
  doc.setFillColor('#f1e9df');
  doc.rect(margin, y - 5, pageW - margin * 2, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(ESPRESSO);
  doc.text('Artikel', margin + 2, y);
  doc.text('Aantal', pageW - margin - 40, y, { align: 'right' });
  doc.text('Eenheid', pageW - margin - 2, y, { align: 'right' });

  // Regels
  y += 9;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor('#222222');
  for (const line of lines) {
    if (y > 270) {
      doc.addPage();
      y = 20;
    }
    doc.text(line.label, margin + 2, y, { maxWidth: pageW - margin * 2 - 50 });
    doc.text(fmtQty(line.quantity), pageW - margin - 40, y, { align: 'right' });
    doc.text(line.unit, pageW - margin - 2, y, { align: 'right' });
    if (line.note) {
      y += 5;
      doc.setFontSize(8);
      doc.setTextColor(SAND);
      doc.text(`↳ ${line.note}`, margin + 4, y);
      doc.setFontSize(10);
      doc.setTextColor('#222222');
    }
    y += 7;
    doc.setDrawColor('#eee5da');
    doc.line(margin, y - 4, pageW - margin, y - 4);
  }

  if (order.note) {
    y += 6;
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(SAND);
    doc.text(`Opmerking: ${order.note}`, margin, y, { maxWidth: pageW - margin * 2 });
  }

  // Voettekst
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(SAND);
  doc.text(
    `Gegenereerd met MUTFAK · ${tenant.name} · bon ${order.order_number}`,
    margin,
    287,
  );

  return doc;
}

/** Open/download de bon-PDF in de browser. */
export async function downloadOrderPdf(data: BonData) {
  const doc = await buildOrderPdf(data);
  doc.save(`bestelbon-${data.order.order_number}.pdf`);
}

/** Geef de PDF als base64 (voor verzending via edge function). */
export async function orderPdfBase64(data: BonData): Promise<string> {
  const doc = await buildOrderPdf(data);
  return doc.output('datauristring').split(',')[1] ?? '';
}
