import { useState } from 'react';
import { Store } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/auth/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/primitives';
import { errorMessage, slugify } from '@/lib/utils';

export function OnboardingPage() {
  const { refresh, signOut } = useAuth();
  const [company, setCompany] = useState('');
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const { error } = await supabase.rpc('onboard_tenant', {
        p_company_name: company.trim(),
        p_slug: slugify(company),
        p_display_name: name.trim(),
        p_pin: pin || null,
      });
      if (error) throw error;
      await refresh();
    } catch (e2) {
      setErr(errorMessage(e2));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-400 shadow-glow">
            <Store size={26} className="text-espresso-900" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-extrabold">Stel je zaak in</h1>
            <p className="text-sand-400">Je wordt eigenaar van deze zaak.</p>
          </div>
        </div>

        <form onSubmit={submit} className="surface-raised space-y-4 rounded-3xl p-7">
          <div>
            <Label htmlFor="company">Naam van de zaak</Label>
            <Input
              id="company"
              required
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Bistro De Kade"
            />
          </div>
          <div>
            <Label htmlFor="name">Jouw naam</Label>
            <Input
              id="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Voornaam"
            />
          </div>
          <div>
            <Label htmlFor="pin">Pincode voor het wandscherm (optioneel)</Label>
            <Input
              id="pin"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="4 tot 6 cijfers"
            />
          </div>

          {err && <p className="rounded-lg bg-urgent/15 px-3 py-2 text-sm text-red-200">{err}</p>}

          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? 'Bezig…' : 'Zaak aanmaken'}
          </Button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full text-center text-sm text-sand-400 hover:text-gold-300"
          >
            Afmelden
          </button>
        </form>
      </div>
    </div>
  );
}
