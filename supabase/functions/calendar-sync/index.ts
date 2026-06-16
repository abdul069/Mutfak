// =============================================================================
// MUTFAK — edge function: synchroniseer een externe agenda naar calendar_events.
// =============================================================================
// Eerste stap: READ van een iCal/CalDAV-feed (.ics) en upsert in calendar_events.
// De architectuur is voorbereid op Google/Microsoft (OAuth) en op write-back:
//   - provider 'ical'      -> implementeert deze functie (read).
//   - provider 'google'/'microsoft' -> haal events via hun REST API met de
//     opgeslagen tokens; refresh waar nodig; zelfde upsert-logica.
//
// We gebruiken de SERVICE ROLE key omdat dit een achtergrondtaak is die tokens
// leest uit calendar_integrations (owner-only via RLS) en events upsert per
// tenant. Tenant-isolatie blijft gegarandeerd: we filteren expliciet op de
// tenant van de integratie.
//
// Deploy:  supabase functions deploy calendar-sync
// =============================================================================

import { createClient } from 'jsr:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface VEvent {
  uid: string;
  summary: string;
  start: string; // ISO
  end: string | null;
  location: string | null;
  rrule: string | null;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const { integration_id } = (await req.json()) as { integration_id: string };
    if (!integration_id) return json({ error: 'integration_id ontbreekt' }, 400);

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const { data: integ, error: iErr } = await admin
      .from('calendar_integrations')
      .select('*')
      .eq('id', integration_id)
      .single();
    if (iErr || !integ) return json({ error: 'Integratie niet gevonden' }, 404);

    if (integ.provider !== 'ical' || !integ.ical_url) {
      return json(
        { error: `Provider '${integ.provider}' nog niet ondersteund in deze versie` },
        501,
      );
    }

    // 1) Haal de .ics-feed op.
    const res = await fetch(integ.ical_url);
    if (!res.ok) {
      await admin
        .from('calendar_integrations')
        .update({ status: 'fout', last_error: `Feed onbereikbaar (${res.status})` })
        .eq('id', integration_id);
      return json({ error: `Feed onbereikbaar (${res.status})` }, 502);
    }
    const ics = await res.text();
    const events = parseIcs(ics);

    // 2) Upsert elke VEVENT als calendar_event (gekoppeld aan deze integratie).
    let upserts = 0;
    for (const ev of events) {
      const { error: upErr } = await admin
        .from('calendar_events')
        .upsert(
          {
            tenant_id: integ.tenant_id,
            title: ev.summary || '(geen titel)',
            kind: guessKind(ev.summary),
            starts_at: ev.start,
            ends_at: ev.end,
            location: ev.location,
            rrule: ev.rrule,
            integration_id: integ.id,
            external_uid: ev.uid,
          },
          { onConflict: 'integration_id,external_uid' },
        );
      if (!upErr) upserts++;
    }

    await admin
      .from('calendar_integrations')
      .update({ status: 'actief', last_error: null, last_synced_at: new Date().toISOString() })
      .eq('id', integration_id);

    return json({ ok: true, parsed: events.length, upserts });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Onbekende fout' }, 500);
  }
});

/** Minimale iCal-parser: genoeg voor VEVENT met DTSTART/DTEND/SUMMARY/RRULE. */
function parseIcs(ics: string): VEvent[] {
  // Unfold (regels die met spatie/tab beginnen horen bij de vorige regel).
  const lines = ics.replace(/\r\n[ \t]/g, '').split(/\r?\n/);
  const out: VEvent[] = [];
  let cur: Partial<VEvent> | null = null;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') cur = {};
    else if (line === 'END:VEVENT') {
      if (cur?.uid && cur.start) {
        out.push({
          uid: cur.uid,
          summary: cur.summary ?? '',
          start: cur.start,
          end: cur.end ?? null,
          location: cur.location ?? null,
          rrule: cur.rrule ?? null,
        });
      }
      cur = null;
    } else if (cur) {
      const idx = line.indexOf(':');
      if (idx === -1) continue;
      const rawKey = line.slice(0, idx);
      const value = line.slice(idx + 1);
      const key = rawKey.split(';')[0];
      if (key === 'UID') cur.uid = value;
      else if (key === 'SUMMARY') cur.summary = unescapeIcs(value);
      else if (key === 'LOCATION') cur.location = unescapeIcs(value);
      else if (key === 'RRULE') cur.rrule = value;
      else if (key === 'DTSTART') cur.start = parseIcsDate(value);
      else if (key === 'DTEND') cur.end = parseIcsDate(value);
    }
  }
  return out;
}

function parseIcsDate(v: string): string {
  // Formaten: 20260616T080000Z, 20260616T080000, 20260616 (date only).
  const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return new Date(v).toISOString();
  const [, y, mo, d, h = '00', mi = '00', s = '00', z] = m;
  const iso = `${y}-${mo}-${d}T${h}:${mi}:${s}${z ? 'Z' : ''}`;
  return new Date(iso).toISOString();
}

function unescapeIcs(v: string): string {
  return v.replace(/\\n/g, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');
}

function guessKind(summary: string): string {
  const s = summary.toLowerCase();
  if (/lever|bestel|groothandel/.test(s)) return 'levering';
  if (/kuis|schoonmaak|poets/.test(s)) return 'schoonmaak';
  if (/shift|dienst/.test(s)) return 'shift';
  if (/taak|todo/.test(s)) return 'taak';
  return 'afspraak';
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}
