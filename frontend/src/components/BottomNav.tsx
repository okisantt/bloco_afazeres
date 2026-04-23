import { BarChart3, CalendarCheck2, CheckSquare, LayoutDashboard } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const nav = [
  { to: '/inicio',  label: 'Início',   icon: LayoutDashboard },
  { to: '/tarefas', label: 'Tarefas',  icon: CheckSquare },
  { to: '/metas',   label: 'Metas',    icon: BarChart3 },
  { to: '/habitos', label: 'Hábitos',  icon: CalendarCheck2 },
];

export function BottomNav() {
  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border)]"
      style={{ background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(12px)' }}
    >
      <div className="flex">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center gap-0.5 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]
               text-[10px] font-medium transition-colors
               ${isActive ? 'text-[var(--accent)]' : 'text-[var(--text-3)] hover:text-[var(--text-2)]'}`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={20} strokeWidth={isActive ? 2.2 : 1.6} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
