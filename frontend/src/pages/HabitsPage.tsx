import { Flame, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { habitsApi, type Habit } from '../api';
import { useToast } from '../hooks/useToast';

const toISO = (d: Date) => d.toISOString().slice(0, 10);

function getWeekDays(): { iso: string; label: string; short: string }[] {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - (6 - i));
    const iso = toISO(d);
    const label = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    return { iso, label, short: String(d.getUTCDate()) };
  });
}

function getLast28Days(): string[] {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return Array.from({ length: 28 }, (_, i) => {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - (27 - i));
    return toISO(d);
  });
}

function computeStreak(checkins: string[]): number {
  if (!checkins.length) return 0;
  const set = new Set(checkins);
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const cursor = new Date(today);
  if (!set.has(toISO(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  if (!set.has(toISO(cursor))) return 0;
  let n = 0;
  while (set.has(toISO(cursor))) { n++; cursor.setUTCDate(cursor.getUTCDate() - 1); }
  return n;
}

export function HabitsPage() {
  const toast = useToast();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly'>('daily');

  const weekDays = useMemo(() => getWeekDays(), []);
  const last28 = useMemo(() => getLast28Days(), []);
  const today = weekDays[6].iso;

  const reload = async () => {
    const data = await habitsApi.list().catch(() => null);
    if (data) setHabits(data);
    setLoading(false);
  };

  useEffect(() => { reload(); }, []);

  const onCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const h = await habitsApi.create({ title: title.trim(), description: description.trim(), frequency });
    setHabits((prev) => [h, ...prev]);
    setTitle(''); setDescription(''); setFrequency('daily');
    setShowForm(false);
    toast('Hábito criado');
  };

  const onToggle = async (habit: Habit, date: string) => {
    const has = habit.checkins.includes(date);
    const optimistic = has
      ? { ...habit, checkins: habit.checkins.filter((c) => c !== date) }
      : { ...habit, checkins: [...habit.checkins, date] };
    setHabits((prev) => prev.map((h) => (h.id === habit.id ? optimistic : h)));
    try {
      if (has) {
        await habitsApi.uncheck(habit.id, date);
        if (date === today) toast('Check-in removido', 'info');
      } else {
        await habitsApi.checkIn(habit.id, date);
        if (date === today) toast('Check-in registrado ✓');
      }
    } catch {
      setHabits((prev) => prev.map((h) => (h.id === habit.id ? habit : h)));
      toast('Algo deu errado', 'error');
    }
  };

  const onDelete = async (habit: Habit) => {
    if (!confirm(`Excluir "${habit.title}"?`)) return;
    await habitsApi.remove(habit.id);
    setHabits((prev) => prev.filter((h) => h.id !== habit.id));
    toast('Hábito excluído', 'info');
  };

  const allDoneToday = habits.length > 0 && habits.every((h) => h.checkins.includes(today));

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-8 py-6 sm:py-10">
      <div className="flex items-end justify-between mb-6 sm:mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text)]">Hábitos</h1>
          <p className="text-sm text-[var(--text-3)] mt-1">
            {allDoneToday ? 'Dia perfeito! 🔥' : 'Pequenos passos, todos os dias.'}
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm((v) => !v)}>
          <Plus size={15} /> Novo hábito
        </button>
      </div>

      {showForm && (
        <form onSubmit={onCreate} className="card mb-6 space-y-3 fade-in border-[var(--border-strong)]">
          <input
            className="input font-medium"
            placeholder="Ex: Ler 15 minutos, Exercitar..."
            value={title}
            autoFocus
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setShowForm(false)}
          />
          <textarea
            className="input resize-none"
            placeholder="Descrição (opcional)"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex items-center gap-3">
            <div className="flex gap-1">
              {(['daily', 'weekly'] as const).map((f) => (
                <button key={f} type="button"
                  onClick={() => setFrequency(f)}
                  className={`px-3 py-1.5 text-xs rounded-full transition-colors ${
                    frequency === f
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-stone-100 text-[var(--text-2)] hover:bg-stone-200'
                  }`}
                >
                  {f === 'daily' ? 'Diário' : 'Semanal'}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2 ml-auto">
              <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>Cancelar</button>
              <button type="submit" className="btn-primary" disabled={!title.trim()}>Criar</button>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => <div key={i} className="card h-36 animate-pulse bg-stone-100" />)}
        </div>
      ) : habits.length === 0 ? (
        <div className="text-center py-20 text-[var(--text-3)]">
          <p className="text-4xl mb-3">↻</p>
          <p className="text-[var(--text-2)] font-medium">Nenhum hábito ainda.</p>
          <p className="text-sm mt-1">Comece pequeno. Uma coisa de cada vez.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {habits.map((h) => {
            const streak = computeStreak(h.checkins);
            const doneToday = h.checkins.includes(today);
            const set = new Set(h.checkins);
            const rate28 = last28.filter((d) => set.has(d)).length;
            return (
              <div key={h.id} className="card group fade-in">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-[var(--text)]">{h.title}</h3>
                      <span className="badge bg-stone-100 text-stone-500 text-[10px]">
                        {h.frequency === 'daily' ? 'diário' : 'semanal'}
                      </span>
                      {streak > 1 && (
                        <span className="badge bg-orange-50 text-orange-500 text-[10px] gap-0.5">
                          <Flame size={10} /> {streak}d seguidos
                        </span>
                      )}
                    </div>
                    {h.description && (
                      <p className="text-xs text-[var(--text-3)] mt-0.5">{h.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onToggle(h, today)}
                      className={`btn transition-all ${
                        doneToday
                          ? 'bg-emerald-500 text-white hover:bg-emerald-600 px-3 py-1.5'
                          : 'btn-secondary px-3 py-1.5'
                      }`}
                    >
                      {doneToday ? (
                        <>
                          <svg viewBox="0 0 10 8" width="12" height="12" fill="none">
                            <path d="M1 4L3.5 7L9 1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          Feito
                        </>
                      ) : 'Marcar hoje'}
                    </button>
                    <button
                      onClick={() => onDelete(h)}
                      className="btn-danger p-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Week row */}
                <div className="grid grid-cols-7 gap-1 mb-3">
                  {weekDays.map(({ iso, label, short }) => {
                    const checked = set.has(iso);
                    const isToday = iso === today;
                    return (
                      <button
                        key={iso}
                        onClick={() => onToggle(h, iso)}
                        title={iso}
                        className={`flex flex-col items-center gap-0.5 sm:gap-1 py-1 sm:py-1.5 rounded-lg text-[9px] sm:text-[10px] transition-all
                          ${checked
                            ? 'bg-[var(--accent)] text-white'
                            : isToday
                            ? 'bg-stone-100 text-[var(--text)] ring-1 ring-[var(--border-strong)]'
                            : 'bg-stone-50 text-[var(--text-3)] hover:bg-stone-100'
                          }`}
                      >
                        <span className="font-semibold">{short}</span>
                        <span className="opacity-60 capitalize hidden xs:inline">{label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* 28-day mini grid */}
                <div className="flex items-center gap-3">
                  <div className="flex gap-0.5 flex-1">
                    {last28.map((d) => (
                      <button
                        key={d}
                        onClick={() => onToggle(h, d)}
                        title={d}
                        className={`flex-1 h-2 rounded-sm transition-colors ${
                          set.has(d) ? 'bg-[var(--accent)]' : 'bg-stone-100 hover:bg-stone-200'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-[var(--text-3)] shrink-0 tabular-nums">
                    {rate28}/28
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
