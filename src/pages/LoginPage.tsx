import { useState } from 'react';
import { ChefHat } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/primitives';
import { errorMessage } from '@/lib/utils';

export function LoginPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setInfo(null);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setInfo(
          'Account aangemaakt. Als e-mailbevestiging aanstaat, controleer je inbox. Daarna kun je je zaak instellen.',
        );
      }
    } catch (e2) {
      setErr(errorMessage(e2));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-terracotta-500 shadow-glow">
            <ChefHat size={34} className="text-white" />
          </div>
          <h1 className="font-display text-5xl font-extrabold tracking-tight">MUTFAK</h1>
          <p className="mt-2 text-sand-400">Keukenbeheer voor de horeca</p>
        </div>

        <form onSubmit={submit} className="surface-raised space-y-4 rounded-3xl p-7">
          <div>
            <Label htmlFor="email">E-mailadres</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jij@jouwzaak.be"
            />
          </div>
          <div>
            <Label htmlFor="password">Wachtwoord</Label>
            <Input
              id="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {err && (
            <p className="rounded-lg bg-urgent/15 px-3 py-2 text-sm text-red-200">{err}</p>
          )}
          {info && (
            <p className="rounded-lg bg-success/15 px-3 py-2 text-sm text-green-200">{info}</p>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? 'Even geduld…' : mode === 'login' ? 'Aanmelden' : 'Account aanmaken'}
          </Button>

          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login');
              setErr(null);
              setInfo(null);
            }}
            className="w-full text-center text-sm text-sand-400 hover:text-gold-300"
          >
            {mode === 'login'
              ? 'Nog geen zaak? Maak een account aan'
              : 'Al een account? Meld je aan'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-sand-500">
          Wandscherm in de keuken? Meld de tablet één keer aan en gebruik daarna de
          pincode-vergrendeling om snel van medewerker te wisselen.
        </p>
      </div>
    </div>
  );
}
