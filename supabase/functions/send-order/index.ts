// =============================================================================
// MUTFAK — edge function: verstuur een bestelbon per e-mail (met PDF-bijlage).
// =============================================================================
// Aangeroepen vanuit de client met de JWT van de verantwoordelijke. We
// gebruiken die JWT zodat mark_order_sent() onder de juiste RLS-context draait.
// E-mail via Resend (https://resend.com) — vervangbaar door elke SMTP/ESP.
//
// Deploy:  supabase functions deploy send-order
// Secrets: supabase secrets set RESEND_API_KEY=... ORDER_FROM_EMAIL=...
// =============================================================================

import { createClient } from 'jsr:@supabase/supabase-js@2';

interface Payload {
  purchase_order_id: string;
  to_email: string;
  pdf_base64: string;
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    const { purchase_order_id, to_email, pdf_base64 } = (await req.json()) as Payload;

    if (!purchase_order_id || !to_email) {
      return json({ error: 'purchase_order_id en to_email zijn verplicht' }, 400);
    }

    // Client met de gebruiker-JWT => RLS + auth_can_approve() gelden.
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );

    // Haal bon-info op (RLS beperkt tot eigen zaak).
    const { data: po, error: poErr } = await supabase
      .from('purchase_orders')
      .select('order_number, note')
      .eq('id', purchase_order_id)
      .single();
    if (poErr || !po) return json({ error: 'Bestelbon niet gevonden' }, 404);

    const resendKey = Deno.env.get('RESEND_API_KEY');
    const fromEmail = Deno.env.get('ORDER_FROM_EMAIL') ?? 'bestellingen@mutfak.app';

    if (!resendKey) {
      return json({ error: 'E-maildienst niet geconfigureerd (RESEND_API_KEY ontbreekt)' }, 503);
    }

    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [to_email],
        subject: `Bestelbon ${po.order_number}`,
        text:
          `Beste,\n\nIn bijlage vindt u onze bestelbon ${po.order_number}.` +
          (po.note ? `\n\nOpmerking: ${po.note}` : '') +
          `\n\nMet vriendelijke groet`,
        attachments: [
          { filename: `bestelbon-${po.order_number}.pdf`, content: pdf_base64 },
        ],
      }),
    });

    if (!emailRes.ok) {
      const detail = await emailRes.text();
      return json({ error: `E-mail mislukt: ${detail}` }, 502);
    }

    // Markeer als verzonden via SECURITY DEFINER RPC (audit-log inbegrepen).
    const { error: rpcErr } = await supabase.rpc('mark_order_sent', {
      p_po_id: purchase_order_id,
      p_to_email: to_email,
    });
    if (rpcErr) return json({ error: rpcErr.message }, 500);

    return json({ ok: true, order_number: po.order_number });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Onbekende fout' }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}
