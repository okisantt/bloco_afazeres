import { CalendarCheck2, LayoutDashboard, ListTodo, Moon, Sun, Target } from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';

const NAV = [
  { to: '/inicio', label: 'Início', icon: LayoutDashboard },
  { to: '/tarefas', label: 'Tarefas', icon: ListTodo },
  { to: '/metas', label: 'Metas', icon: Target },
  { to: '/habitos', label: 'Hábitos', icon: CalendarCheck2 },
];

export function Layout() {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'escuro');

  function toggleTheme() {
    const theme = dark ? 'claro' : 'escuro';
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('tema', theme);
    setDark(!dark);
  }

  const themeButton = (
    <button type="button" onClick={toggleTheme} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-2 hover:bg-surface/60 hover:text-ink">
      {dark ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />} {dark ? 'Tema claro' : 'Tema escuro'}
    </button>
  );

  return (
    <div className="flex h-full">
      <aside className="hidden h-full w-60 shrink-0 flex-col border-r border-line bg-side p-3 md:flex">
        <div className="flex items-center gap-2.5 px-2 pb-5 pt-3">
          <img src="/favicon.svg" alt="" width={30} height={30} />
          <strong className="text-[15px] leading-tight">Bloco de Afazeres</strong>
        </div>
        <nav aria-label="Principal" className="flex-1 space-y-0.5">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition ${isActive ? 'border-line bg-surface font-medium text-ink shadow-xs' : 'border-transparent text-ink-2 hover:bg-surface/60 hover:text-ink'}`}>
              <Icon size={16} aria-hidden /> {label}
            </NavLink>
          ))}
        </nav>
        {themeButton}
      </aside>

      <main className="flex-1 overflow-y-auto pb-20 md:pb-0"><Outlet /></main>

      <nav aria-label="Principal, no celular" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${isActive ? 'text-ink' : 'text-ink-3'}`}>
            <Icon size={20} aria-hidden /> {label}
          </NavLink>
        ))}
        <button type="button" onClick={toggleTheme} className="flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-ink-3">
          {dark ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />} Tema
        </button>
      </nav>
    </div>
  );
}
