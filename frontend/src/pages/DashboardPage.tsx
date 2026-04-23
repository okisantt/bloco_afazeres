import { AlertCircle, CheckCircle2, Flame, Target } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { goalsApi, habitsApi, tasksApi, type Goal, type Habit, type Task } from '../api';

const toISO = (d: Date) => d.toISOString().slice(0, 10);

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function streak(checkins: string[]) {
  if (!checkins.length) return 0;
  const set = new Set(checkins);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const cursor = new Date(today);
  if (!set.has(toISO(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  if (!set.has(toISO(cursor))) return 0;
  let n = 0;
  while (set.has(toISO(cursor))) {
    n++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return n;
}

export function DashboardPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([tasksApi.list(), goalsApi.list(), habitsApi.list()])
      .then(([t, g, h]) => { setTasks(t); setGoals(g); setHabits(h); })
      .finally(() => setLoading(false));
  }, []);

  const today = toISO(new Date());
  const pending = tasks.filter((t) => !t.done);
  const overdue = pending.filter((t) => t.due_date && t.due_date < today);
  const doneToday = tasks.filter((t) => t.done).length;
  const habitsCheckedToday = habits.filter((h) => h.checkins.includes(today));
  const habitsPendingToday = habits.filter((h) => !h.checkins.includes(today));
  const topGoals = goals.filter((g) => g.target_value > 0).slice(0, 3);

  const weekday = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long', day: 'numeric', month: 'long',
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-[var(--text-3)] text-sm">
        Carregando...
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-8 py-6 sm:py-10">
      {/* Header */}
      <div className="mb-6 sm:mb-10">
        <p className="text-[var(--text-3)] text-sm capitalize">{weekday}</p>
        <h1 className="text-3xl font-bold text-[var(--text)] mt-1">
          {greeting()} 👋
        </h1>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-6 sm:mb-10">
        <StatCard
          label="pendentes"
          value={pending.length}
          sublabel={doneToday ? `${doneToday} feita${doneToday > 1 ? 's' : ''} hoje` : undefined}
          link="/tarefas"
          warn={overdue.length > 0}
        />
        <StatCard
          label={goals.length === 1 ? 'meta ativa' : 'metas ativas'}
          value={goals.length}
          sublabel={
            topGoals.length
              ? `${Math.round(topGoals.reduce((a, g) => a + (g.current_value / g.target_value) * 100, 0) / topGoals.length)}% média`
              : undefined
          }
          link="/metas"
        />
        <StatCard
          label={habits.length === 1 ? 'hábito' : 'hábitos'}
          value={habitsCheckedToday.length}
          sublabel={`de ${habits.length}`}
          link="/habitos"
        />
      </div>

      {/* Overdue warning */}
      {overdue.length > 0 && (
        <div className="flex items-center gap-2.5 p-3.5 mb-6 rounded-lg bg-red-50 border border-red-200 fade-in">
          <AlertCircle size={15} className="text-red-500 shrink-0" />
          <span className="text-sm text-red-700">
            {overdue.length === 1
              ? '1 tarefa está atrasada.'
              : `${overdue.length} tarefas estão atrasadas.`}
          </span>
          <Link to="/tarefas" className="ml-auto text-xs font-medium text-red-600 hover:underline">
            Ver →
          </Link>
        </div>
      )}

      {/* Habits today */}
      {habits.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xs uppercase tracking-wider text-[var(--text-3)] font-semibold mb-3">
            Hábitos hoje
          </h2>
          <div className="space-y-2">
            {habits.map((h) => {
              const done = h.checkins.includes(today);
              const s = streak(h.checkins);
              return (
                <div key={h.id} className="flex items-center gap-3 card">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      done ? 'bg-emerald-500' : 'bg-[var(--border)]'
                    }`}
                  >
                    {done && <CheckCircle2 size={13} className="text-white" />}
                  </div>
                  <span className={`text-sm flex-1 ${done ? 'text-[var(--text-3)] line-through' : 'text-[var(--text)]'}`}>
                    {h.title}
                  </span>
                  {s > 1 && (
                    <span className="flex items-center gap-1 text-xs text-orange-500 font-medium">
                      <Flame size={12} />
                      {s}
                    </span>
                  )}
                  {!done && (
                    <Link to="/habitos" className="text-xs text-[var(--text-3)] hover:text-[var(--text)]">
                      Marcar
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
          {habitsPendingToday.length === 0 && habits.length > 0 && (
            <p className="text-sm text-emerald-600 mt-3 font-medium">
              Todos os hábitos feitos hoje! 🎉
            </p>
          )}
        </section>
      )}

      {/* Priority tasks */}
      {pending.length > 0 && (
        <section className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs uppercase tracking-wider text-[var(--text-3)] font-semibold">
              Para fazer
            </h2>
            <Link to="/tarefas" className="text-xs text-[var(--text-3)] hover:text-[var(--text)]">
              ver todas →
            </Link>
          </div>
          <div className="space-y-2">
            {pending
              .sort((a, b) => {
                const p: Record<string, number> = { alta: 0, media: 1, baixa: 2 };
                return (p[a.priority] ?? 1) - (p[b.priority] ?? 1);
              })
              .slice(0, 5)
              .map((t) => (
                <div key={t.id} className="flex items-center gap-3 card">
                  <PriorityDot p={t.priority} />
                  <span className="text-sm text-[var(--text)] flex-1 truncate">{t.title}</span>
                  {t.due_date && (
                    <span className={`text-xs ${t.due_date < today ? 'text-red-500' : 'text-[var(--text-3)]'}`}>
                      {relDate(t.due_date)}
                    </span>
                  )}
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Top goals */}
      {topGoals.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs uppercase tracking-wider text-[var(--text-3)] font-semibold">
              Metas
            </h2>
            <Link to="/metas" className="text-xs text-[var(--text-3)] hover:text-[var(--text)]">
              ver todas →
            </Link>
          </div>
          <div className="space-y-2">
            {topGoals.map((g) => {
              const pct = Math.min(100, (g.current_value / g.target_value) * 100);
              return (
                <div key={g.id} className="card">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-[var(--text)]">{g.title}</span>
                    <span className="flex items-center gap-1 text-xs text-[var(--text-3)]">
                      <Target size={11} />
                      {g.current_value}/{g.target_value}{g.unit ? ` ${g.unit}` : ''}
                    </span>
                  </div>
                  <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent)] rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Empty state */}
      {tasks.length === 0 && goals.length === 0 && habits.length === 0 && (
        <div className="text-center py-20 text-[var(--text-3)]">
          <p className="text-4xl mb-4">✦</p>
          <p className="font-medium text-[var(--text-2)]">Começar é o mais difícil.</p>
          <p className="text-sm mt-1">Adicione uma tarefa, meta ou hábito para começar.</p>
        </div>
      )}
    </div>
  );
}

function StatCard({
  value, label, sublabel, link, warn,
}: {
  value: number; label: string; sublabel?: string; link: string; warn?: boolean;
}) {
  return (
    <Link to={link} className="card-hover block">
      <p className={`text-2xl font-bold leading-none ${warn ? 'text-red-500' : 'text-[var(--text)]'}`}>
        {value}
      </p>
      <p className="text-xs text-[var(--text-2)] mt-1">{label}</p>
      {sublabel && <p className="text-[10px] text-[var(--text-3)] mt-0.5">{sublabel}</p>}
    </Link>
  );
}

function PriorityDot({ p }: { p: string }) {
  const colors: Record<string, string> = {
    alta: 'bg-red-400',
    media: 'bg-amber-400',
    baixa: 'bg-stone-300',
  };
  return <span className={`w-2 h-2 rounded-full shrink-0 ${colors[p] ?? 'bg-stone-300'}`} />;
}

function relDate(iso: string): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(iso + 'T00:00:00');
  const diff = Math.round((d.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return 'hoje';
  if (diff === 1) return 'amanhã';
  if (diff === -1) return 'ontem';
  if (diff < 0) return `${Math.abs(diff)}d atrás`;
  return `em ${diff}d`;
}
