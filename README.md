# MUTFAK

**Digitaal keuken-whiteboard, bestellijst & planner voor de horeca.**
Multi-tenant SaaS, gebouwd voor een wandscherm in de keuken (Raspberry Pi +
touch, liggend) én voor de telefoon/browser van de verantwoordelijke.

- **Bestellijst (whiteboard)** — personeel zet op wat tekort is, via de
  voorraadlijst of vrije tekst, met aantal en prioriteit. Sorteert automatisch.
- **Goedkeuring + bestelbon** — verantwoordelijke keurt goed en bundelt tot een
  bestelbon met uniek bonnummer; PDF + e-mail naar de leverancier; alles gelogd.
- **Planner / agenda** — shiften, taken, leveringen, schoonmaak. Leveringen
  linken naar leveranciers. Externe agenda's (Google/Outlook/iCal) koppelbaar.
- **Realtime** — alles synchroniseert live tussen wandscherm en telefoon.
- **Multi-tenant** — strikte data-isolatie per zaak via Postgres Row Level
  Security.

---

## Tech-stack

| Laag | Keuze |
|------|-------|
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS (eigen "espresso" designsysteem) |
| Backend / DB / Auth / Realtime | Supabase (Postgres + RLS + Realtime) |
| Server-logica | Supabase Edge Functions (Deno) |
| PDF | jsPDF (client-side, lazy geladen) |
| E-mail | Resend (vervangbaar) |

---

## 1. Lokaal draaien

### Vereisten
- Node 20+ en npm
- Een Supabase-project (cloud, gratis tier volstaat) **of** de
  [Supabase CLI](https://supabase.com/docs/guides/local-development) voor een
  volledig lokale stack.

### A. Snelste weg — Supabase cloud

1. Maak een project op [supabase.com](https://supabase.com).
2. Pas het databaseschema toe. Plak de migraties uit `supabase/migrations/`
   (in volgorde) in de **SQL Editor**, of gebruik de CLI:
   ```bash
   supabase link --project-ref <jouw-ref>
   supabase db push
   ```
3. Zet de frontend-config:
   ```bash
   cp .env.example .env
   ```
   Vul `VITE_SUPABASE_URL` en `VITE_SUPABASE_ANON_KEY` in
   (Supabase → Project Settings → API).
4. Installeer en start:
   ```bash
   npm install
   npm run dev
   ```
   → http://localhost:5173

5. Registreer een account in de app. De eerste keer kies je **"Stel je zaak
   in"** — je wordt eigenaar van die zaak.

### B. Volledig lokaal (Supabase CLI)

```bash
supabase start          # start Postgres + Auth + Realtime lokaal
supabase db reset       # past alle migraties toe (+ optionele seed.sql)
# Zet in .env de lokale URL + anon key die 'supabase start' toont
npm install && npm run dev
```

---

## 2. Edge functions (bestelbon-mail & agenda-sync)

```bash
# E-mail van bestelbonnen
supabase functions deploy send-order
supabase secrets set RESEND_API_KEY=re_xxx ORDER_FROM_EMAIL=bestellingen@jouwzaak.be

# Externe agenda inlezen (iCal/CalDAV)
supabase functions deploy calendar-sync
```

> Zonder `send-order` blijft de app werken: bij versturen wordt de bon dan
> gemarkeerd als verzonden en de PDF lokaal gedownload om manueel te mailen.

---

## 3. Rollen & gebruikersbeheer

| Rol | Mag |
|-----|-----|
| **medewerker** | items toevoegen/bewerken op de bestellijst |
| **verantwoordelijke** | + goedkeuren, bestelbonnen, leveranciers, planner |
| **eigenaar** | + gebruikers en agenda-koppelingen beheren |

Nieuwe collega's registreren zelf met hun e-mail (scherm "Account aanmaken").
Ze komen dan op het onboarding-scherm. De eigenaar koppelt hen aan de zaak en
kent een rol toe met de RPC `link_member()` (SQL Editor):

```sql
select link_member(
  '<auth-user-id>',        -- uit Supabase → Authentication → Users
  'Voornaam',
  'medewerker',            -- of 'verantwoordelijke'
  '1234'                   -- optionele pincode (4-6 cijfers)
);
```

Een zelfbedienings-uitnodigingsflow (Supabase Admin invite) kan hier later
bovenop; de databasekant (`link_member`, `set_pin`) is er al klaar voor.

---

## 4. Raspberry Pi — kiosk-modus

Doel: de Pi start op in fullscreen Chromium zonder browserchrome, liggend
georiënteerd, op het wandscherm.

### 4.1 App serveren
Bouw de app en serveer ze (op de Pi zelf of op een server/Vercel/Netlify):
```bash
npm run build
npm run preview   # http://<pi-ip>:4173   (of host via nginx/caddy)
```

### 4.2 Scherm liggend zetten
`/boot/firmware/config.txt` (Pi 4/5):
```
display_rotate=1      # 90°; gebruik 3 voor 270°
```

### 4.3 Chromium in kiosk starten
Installeer en gebruik het meegeleverde script:
```bash
sudo apt install -y chromium-browser unclutter
cp scripts/kiosk.sh ~/kiosk.sh && chmod +x ~/kiosk.sh
```
`~/kiosk.sh` opent de app fullscreen, verbergt de cursor en herstart Chromium
bij een crash. Pas bovenaan het script de `URL` aan.

### 4.4 Automatisch starten (systemd user service)
```bash
mkdir -p ~/.config/systemd/user
cp scripts/mutfak-kiosk.service ~/.config/systemd/user/
systemctl --user enable --now mutfak-kiosk.service
sudo loginctl enable-linger $USER   # start ook zonder ingelogde sessie
```

### 4.5 Wandscherm-aanmelding
Meld de Pi één keer aan met een toestel-account (sessie blijft bewaard). Gebruik
daarna de pincodes per medewerker voor snelle attributie. De PIN-hashes staan
veilig in `profiles.pin_hash` (bcrypt) en verlaten de server nooit.

---

## 5. Designsysteem

Eén bron van waarheid in `tailwind.config.ts`: warme **espresso**-basis met
**terracotta**, **amber** en **goud** accenten, display-font *Bricolage
Grotesque* + body-font *Inter*, kiosk-leesbare schaal en grote touch-targets.
`prefers-reduced-motion` en hoog contrast worden gerespecteerd
(`src/index.css`).

---

## 6. Projectstructuur

```
supabase/
  migrations/        schema, functies, RLS, onboarding + realtime
  functions/         send-order (mail+PDF), calendar-sync (iCal read)
  seed.sql           optionele demo-data (geen fundament)
src/
  auth/              AuthProvider + rol-permissies
  hooks/             realtime data-hooks per domein
  lib/               supabase client, types, pdf, utils
  components/        ui-primitieven, layout, order, planner
  pages/             bestellijst, bonnen, planner, voorraad, beheer
scripts/             Raspberry Pi kiosk-helpers
```

---

## 7. Scripts

```bash
npm run dev         # ontwikkelserver
npm run build       # typecheck + productiebuild
npm run preview     # productiebuild serveren (kiosk)
npm run lint        # eslint
npm run typecheck   # alleen types
```

---

## Roadmap (architectuur ligt klaar)

- Tweerichtings-sync naar Google/Microsoft (OAuth-velden + `direction` staan
  klaar in `calendar_integrations`; `calendar-sync` is uitbreidbaar per provider).
- Self-service uitnodigingen en pincode-beheer in de UI.
- Voorraadniveaus & automatische bestelsuggesties.
