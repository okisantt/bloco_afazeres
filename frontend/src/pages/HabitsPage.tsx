import { FormEvent, useEffect, useMemo, useState } from 'react';
import { habitsApi, type Habit } from '../api';

const toISO = (d: Date) => d.toISOString().slice(0, 10);

function lastNDays(n: number): string[] {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - (n - 1 - i));
    return toISO(d);
  });
}

function computeStreak(checkins: string[]): number {
  if (checkins.length === 0) return 0;
  const set = new Set(checkins);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  let streak = 0;
  const cursor = new Date(today);
  if (!set.has(toISO(cursor))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!set.has(toISO(cursor))) return 0;
  }
  while (set.has(toISO(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly'>('daily');

  const days = useMemo(() => lastNDays(14), []);
  const today = days[days.length - 1];

  const reload = async () => {
    try {
      setHabits(await habitsApi.list());
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload();
  }, []);

  const onCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await habitsApi.create({
      title: title.trim(),
      description: description.trim(),
      frequency,
    });
    setTitle('');
    setDescription('');
    setFrequency('daily');
    reload();
  };

  const onToggle = async (habit: Habit, date: string) => {
    const has = habit.checkins.includes(date);
    if (has) {
      await habitsApi.uncheck(habit.id, date);
    } else {
      await habitsApi.checkIn(habit.id, date);
    }
    reload();
  };

  const onDelete = async (habit: Habit) => {
    if (!confirm(`Excluir hábito "${habit.title}"?`)) return;
    await habitsApi.remove(habit.id);
    reload();
  };

  return (
    <div className="max-w-4xl mx-auto px-8 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-ink-900">Hábitos</h1>
        <p className="text-ink-500 mt-1 text-sm">Pequenos passos, todos os dias.</p>
      </header>

      <form onSubmit={onCreate} className="card mb-8 space-y-3">
        <input
          className="input text-base font-medium"
          placeholder="Novo hábito (ex: Ler 15 min)..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="input"
          placeholder="Descrição (opcional)"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="flex items-center gap-3">
          <select
            className="input w-auto"
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as 'daily' | 'weekly')}
          >
            <option value="daily">Diário</option>
            <option value="weekly">Semanal</option>
          </select>
          <button type="submit" className="btn-primary ml-auto">
            Adicionar
          </button>
        </div>
      </form>

      {loading && <p className="text-ink-400 text-sm">Carregando...</p>}
      {error && <p className="text-red-600 text-sm">{error}</p>}

      <div className="space-y-4">
        {habits.length === 0 && !loading && (
          <p className="text-ink-400 text-sm italic">Nenhum hábito ainda. Comece pequeno! 🌱</p>
        )}
        {habits.map((h) => {
          const streak = computeStreak(h.checkins);
          const doneToday = h.checkins.includes(today);
          return (
            <div key={h.id} className="card group">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-ink-900">{h.title}</h3>
                    <span className="chip bg-ink-100 text-ink-600">
                      {h.frequency === 'daily' ? 'Diário' : 'Semanal'}
                    </span>
                    {streak > 0 && (
                      <span className="chip bg-orange-100 text-orange-700">
                        🔥 {streak} {streak === 1 ? 'dia' : 'dias'}
                      </span>
                    )}
                  </div>
                  {h.description && (
                    <p className="text-sm text-ink-500 mt-1">{h.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onToggle(h, today)}
                    className={doneToday ? 'btn-primary' : 'btn-ghost border border-ink-200'}
                  >
                    {doneToday ? '✓ Feito hoje' : 'Marcar hoje'}
                  </button>
                  <button
                    onClick={() => onDelete(h)}
                    className="btn-danger opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label="Excluir"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="mt-4 flex gap-1 overflow-x-auto">
                {days.map((d) => {
                  const checked = h.checkins.includes(d);
                  const dt = new Date(d + 'T00:00:00Z');
                  const label = dt.toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                  });
                  return (
                    <button
                      key={d}
                      onClick={() => onToggle(h, d)}
                      title={label}
                      className={`flex-1 min-w-[28px] h-8 rounded text-[10px] font-medium transition-colors ${
                        checked
                          ? 'bg-ink-800 text-white'
                          : 'bg-ink-100 text-ink-400 hover:bg-ink-200'
                      }`}
                    >
                      {dt.getUTCDate()}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
