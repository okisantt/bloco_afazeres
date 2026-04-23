import { FormEvent, useEffect, useState } from 'react';
import { goalsApi, type Goal } from '../api';

export function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetValue, setTargetValue] = useState('100');
  const [unit, setUnit] = useState('');
  const [deadline, setDeadline] = useState('');

  const reload = async () => {
    try {
      setGoals(await goalsApi.list());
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
    await goalsApi.create({
      title: title.trim(),
      description: description.trim(),
      target_value: Number(targetValue) || 100,
      unit: unit.trim(),
      deadline: deadline || null,
    });
    setTitle('');
    setDescription('');
    setTargetValue('100');
    setUnit('');
    setDeadline('');
    reload();
  };

  const onUpdateProgress = async (goal: Goal, next: number) => {
    const clamped = Math.max(0, Math.min(next, goal.target_value));
    await goalsApi.update(goal.id, { current_value: clamped });
    reload();
  };

  const onDelete = async (goal: Goal) => {
    if (!confirm(`Excluir meta "${goal.title}"?`)) return;
    await goalsApi.remove(goal.id);
    reload();
  };

  return (
    <div className="max-w-3xl mx-auto px-8 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-ink-900">Metas</h1>
        <p className="text-ink-500 mt-1 text-sm">Onde você quer chegar, e o quanto já andou.</p>
      </header>

      <form onSubmit={onCreate} className="card mb-8 space-y-3">
        <input
          className="input text-base font-medium"
          placeholder="Nova meta..."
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
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <input
            type="number"
            className="input"
            placeholder="Alvo"
            value={targetValue}
            onChange={(e) => setTargetValue(e.target.value)}
            min="1"
          />
          <input
            className="input"
            placeholder="Unidade (kg, R$, km...)"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
          />
          <input
            type="date"
            className="input"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
          <button type="submit" className="btn-primary">
            Adicionar
          </button>
        </div>
      </form>

      {loading && <p className="text-ink-400 text-sm">Carregando...</p>}
      {error && <p className="text-red-600 text-sm">{error}</p>}

      <div className="space-y-4">
        {goals.length === 0 && !loading && (
          <p className="text-ink-400 text-sm italic">Nenhuma meta ainda. Defina uma! 🎯</p>
        )}
        {goals.map((g) => {
          const pct = g.target_value > 0 ? (g.current_value / g.target_value) * 100 : 0;
          const clampedPct = Math.max(0, Math.min(100, pct));
          return (
            <div key={g.id} className="card group">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-ink-900">{g.title}</h3>
                  {g.description && (
                    <p className="text-sm text-ink-500 mt-1">{g.description}</p>
                  )}
                  {g.deadline && (
                    <p className="text-xs text-ink-400 mt-1">
                      Prazo: {new Date(g.deadline).toLocaleDateString('pt-BR')}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => onDelete(g)}
                  className="btn-danger opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-label="Excluir"
                >
                  ✕
                </button>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="text-ink-600">
                    {g.current_value} / {g.target_value}
                    {g.unit ? ` ${g.unit}` : ''}
                  </span>
                  <span className="text-ink-500 font-medium">{clampedPct.toFixed(0)}%</span>
                </div>
                <div className="h-2 bg-ink-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-ink-800 transition-all duration-300"
                    style={{ width: `${clampedPct}%` }}
                  />
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <button
                    className="btn-ghost"
                    onClick={() => onUpdateProgress(g, g.current_value - 1)}
                  >
                    −1
                  </button>
                  <button
                    className="btn-ghost"
                    onClick={() => onUpdateProgress(g, g.current_value + 1)}
                  >
                    +1
                  </button>
                  <input
                    type="number"
                    className="input w-24 ml-auto"
                    value={g.current_value}
                    onChange={(e) => onUpdateProgress(g, Number(e.target.value) || 0)}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
