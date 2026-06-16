import { ChefHat } from 'lucide-react';

export function ConfigNotice() {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="surface-raised max-w-lg rounded-3xl p-8">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-terracotta-500 shadow-glow">
          <ChefHat size={30} className="text-white" />
        </div>
        <h1 className="font-display text-3xl font-extrabold">MUTFAK is nog niet verbonden</h1>
        <p className="mt-3 text-sand-300">
          Er ontbreken Supabase-gegevens. Kopieer <code className="text-gold-300">.env.example</code> naar{' '}
          <code className="text-gold-300">.env</code> en vul in:
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-espresso-950 p-4 text-sm text-sand-200">
{`VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=...`}
        </pre>
        <p className="mt-4 text-sm text-sand-400">
          Daarna herstart je de dev-server. Zie <code className="text-gold-300">README.md</code> voor
          de volledige opstart en de Raspberry Pi kiosk-modus.
        </p>
      </div>
    </div>
  );
}
