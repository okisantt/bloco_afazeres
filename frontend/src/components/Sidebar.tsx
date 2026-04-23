import { NavLink } from 'react-router-dom';

const items = [
  { to: '/tarefas', label: 'Tarefas', icon: '✓' },
  { to: '/metas', label: 'Metas', icon: '◎' },
  { to: '/habitos', label: 'Hábitos', icon: '↻' },
];

export function Sidebar() {
  return (
    <aside className="w-60 shrink-0 border-r border-ink-200 bg-ink-100/60 h-full flex flex-col">
      <div className="px-4 py-5 border-b border-ink-200">
        <h1 className="text-lg font-semibold text-ink-900 leading-tight">O. Pessoal</h1>
        <p className="text-xs text-ink-500 mt-0.5">Organização MVDS</p>
      </div>
      <nav className="flex-1 px-2 py-3 space-y-1">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-2 px-3 py-1.5 rounded-md text-sm transition-colors ${
                isActive
                  ? 'bg-white text-ink-900 shadow-sm border border-ink-200'
                  : 'text-ink-600 hover:bg-ink-200/50'
              }`
            }
          >
            <span className="text-ink-400 w-4 text-center">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="px-4 py-3 text-[11px] text-ink-400 border-t border-ink-200">
        v0.1.0 · local
      </div>
    </aside>
  );
}
