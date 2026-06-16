import { type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  ClipboardList,
  CheckCircle2,
  CalendarDays,
  Boxes,
  Settings,
  LogOut,
  ChefHat,
} from 'lucide-react';
import { useAuth, useCan } from '@/auth/AuthProvider';
import { cn } from '@/lib/utils';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  approverOnly?: boolean;
}

const NAV: NavItem[] = [
  { to: '/bestellijst', label: 'Bestellijst', icon: <ClipboardList size={26} /> },
  { to: '/goedkeuring', label: 'Bonnen', icon: <CheckCircle2 size={26} />, approverOnly: true },
  { to: '/planner', label: 'Planner', icon: <CalendarDays size={26} /> },
  { to: '/voorraad', label: 'Voorraad', icon: <Boxes size={26} /> },
  { to: '/instellingen', label: 'Beheer', icon: <Settings size={26} />, approverOnly: true },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { profile, tenant, signOut } = useAuth();
  const { canApprove } = useCan();
  const location = useLocation();

  const items = NAV.filter((n) => !n.approverOnly || canApprove);

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Zij-navigatie (desktop / wandscherm) */}
      <aside className="hidden md:flex md:w-64 lg:w-72 flex-col border-r border-espresso-700/60 bg-espresso-850/60 backdrop-blur-sm">
        <div className="flex items-center gap-3 px-6 py-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-terracotta-500 shadow-glow">
            <ChefHat size={26} className="text-white" />
          </div>
          <div>
            <p className="font-display text-2xl font-extrabold leading-none">MUTFAK</p>
            <p className="text-sm text-sand-400">{tenant?.name}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-4 rounded-xl px-4 py-3.5 text-kiosk-sm font-medium transition-colors touch-target',
                  isActive
                    ? 'bg-terracotta-500/15 text-terracotta-200 border border-terracotta-500/30'
                    : 'text-sand-200 hover:bg-espresso-700/60 border border-transparent',
                )
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-espresso-700/60 p-3">
          <div className="flex items-center justify-between rounded-xl px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-sand-100">{profile?.display_name}</p>
              <p className="text-xs capitalize text-sand-500">{profile?.role}</p>
            </div>
            <button
              onClick={() => void signOut()}
              className="touch-target flex items-center justify-center rounded-xl text-sand-300 hover:bg-espresso-700 hover:text-urgent"
              aria-label="Afmelden"
            >
              <LogOut size={22} />
            </button>
          </div>
        </div>
      </aside>

      {/* Inhoud */}
      <main className="flex-1 overflow-x-hidden pb-24 md:pb-0">{children}</main>

      {/* Onder-navigatie (telefoon) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-espresso-700/70 bg-espresso-850/95 backdrop-blur md:hidden">
        {items.map((item) => {
          const active = location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={cn(
                'flex flex-1 flex-col items-center gap-1 py-2.5 text-[0.7rem] font-medium',
                active ? 'text-terracotta-300' : 'text-sand-400',
              )}
            >
              {item.icon}
              {item.label}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
