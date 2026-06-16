import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider';
import { isSupabaseConfigured } from '@/lib/supabase';
import { Spinner } from '@/components/ui/primitives';
import { AppShell } from '@/components/layout/AppShell';
import { LoginPage } from '@/pages/LoginPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { OrderListPage } from '@/pages/OrderListPage';
import { ApprovalPage } from '@/pages/ApprovalPage';
import { PlannerPage } from '@/pages/PlannerPage';
import { InventoryPage } from '@/pages/InventoryPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { ConfigNotice } from '@/pages/ConfigNotice';

export default function App() {
  const { session, profile, loading, needsOnboarding } = useAuth();

  if (!isSupabaseConfigured) return <ConfigNotice />;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner className="h-10 w-10" />
      </div>
    );
  }

  if (!session) return <LoginPage />;
  if (needsOnboarding || !profile) return <OnboardingPage />;

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Navigate to="/bestellijst" replace />} />
        <Route path="/bestellijst" element={<OrderListPage />} />
        <Route path="/goedkeuring" element={<ApprovalPage />} />
        <Route path="/planner" element={<PlannerPage />} />
        <Route path="/voorraad" element={<InventoryPage />} />
        <Route path="/instellingen" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/bestellijst" replace />} />
      </Routes>
    </AppShell>
  );
}
