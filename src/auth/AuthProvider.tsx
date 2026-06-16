import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { Profile, Tenant, UserRole } from '@/lib/database.types';

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  tenant: Tenant | null;
  loading: boolean;
  /** Heeft de gebruiker een sessie maar nog geen profiel (= moet onboarden)? */
  needsOnboarding: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (uid: string | undefined) => {
    if (!uid) {
      setProfile(null);
      setTenant(null);
      return;
    }
    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    setProfile(prof as Profile | null);

    if (prof) {
      const { data: t } = await supabase
        .from('tenants')
        .select('*')
        .eq('id', (prof as Profile).tenant_id)
        .maybeSingle();
      setTenant(t as Tenant | null);
    } else {
      setTenant(null);
    }
  }, []);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    setSession(data.session);
    await loadProfile(data.session?.user.id);
  }, [loadProfile]);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      setSession(data.session);
      await loadProfile(data.session?.user.id);
      setLoading(false);
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      void loadProfile(newSession?.user.id);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setTenant(null);
  }, []);

  const value: AuthState = {
    session,
    profile,
    tenant,
    loading,
    needsOnboarding: Boolean(session) && !profile && !loading,
    refresh,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth moet binnen <AuthProvider> gebruikt worden');
  return ctx;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCan() {
  const { profile } = useAuth();
  const role: UserRole | undefined = profile?.role;
  const canApprove = role === 'verantwoordelijke' || role === 'eigenaar';
  return {
    role,
    isOwner: role === 'eigenaar',
    /** Mag goedkeuren + bestelbonnen versturen. */
    canApprove,
    /** Mag de planner en leveranciers beheren. */
    canManage: canApprove,
    /** Mag items toevoegen aan de bestellijst (iedereen). */
    canAddItems: Boolean(role),
  };
}
