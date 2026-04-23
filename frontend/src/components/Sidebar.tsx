import { BarChart3, CalendarCheck2, CheckSquare, LayoutDashboard } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const nav = [
  { to: '/inicio', label: 'Início', icon: LayoutDashboard },
  { to: '/tarefas', label: 'Tarefas', icon: CheckSquare },
  { to: '/metas', label: 'Metas', icon: BarChart3 },
  { to: '/habitos', label: 'Hábitos', icon: CalendarCheck2 },
];

export function Sidebar() {
  return (
    <aside
      className="hidden md:flex w-56 shrink-0 h-full flex-col border-r border-[var(--border)]"
      style={{ background: '#F2F0EC' }}
    >
      <div className="px-5 pt-6 pb-4">
        <p className="text-[11px] uppercase tracking-widest text-[var(--text-3)] font-semibold">
          Pessoal
        </p>
        <h1 className="text-xl font-bold text-[var(--text)] mt-0.5 leading-tight">
          MVDS
        </h1>
      </div>

      <nav className="flex-1 px-3 space-y-0.5">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all duration-150 ${
                isActive
                  ? 'bg-white text-[var(--text)] font-medium shadow-sm border border-[var(--border)]'
                  : 'text-[var(--text-2)] hover:text-[var(--text)] hover:bg-white/60'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  size={16}
                  className={isActive ? 'text-[var(--accent)]' : 'text-[var(--text-3)]'}
                  strokeWidth={isActive ? 2.2 : 1.8}
                />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-5 py-4 text-[10px] text-[var(--text-3)]">
        v0.1.0
      </div>
    </aside>
  );
}
