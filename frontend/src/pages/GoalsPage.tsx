import { Plus, Trash2 } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { goalsApi, type Goal } from '../api';
import { useToast } from '../hooks/useToast';

function ProgressRing({ pct, size = 64 }: { pct: number; size?: number }) {
  const r = (size - 6) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.min(1, pct / 100));
  return (
    <svg width={size} height={size} className="progress-ring -rotate-90 shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={5} stroke="#F0EDE8" fill="none" />
      <circle
        cx={size / 2} cy={size / 2} r={r} strokeWidth={5}
        stroke={pct >= 100 ? '#10B981' : '#1C1917'} fill="none"
        strokeLinecap="round"
        strokeDasharray={circ} strokeDashoffset={offset}
      />
    </svg>
  );
}

function relDeadline(iso: string) {
  const d = new Date(iso + 'T00:00:00');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diff = Math.round((d.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return { label: 'Vence hoje', warn: true };
  if (diff < 0) return { label: `Venceu há ${Math.abs(diff)}d`, warn: true };
  if (diff === 1) return { label: 'Vence amanhã', warn: false };
  if (diff <= 7) return { label: `${diff}d restantes`, warn: false };
  return {
    label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: '2-digit' }),
    warn: false,
  };
}

export function GoalsPage() {
  const toast = useToast();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetValue, setTargetValue] = useState('100');
  const [unit, setUnit] = useState('');
  const [deadline, setDeadline] = useState('');

  const reload = async () => {
    const data = await goalsApi.list().catch(() => null);
    if (data) setGoals(data);
    setLoading(false);
  };

  useEffect(() => { reload(); }, []);

  const onCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const g = await goalsApi.create({
      title: title.trim(), description: description.trim(),
      target_value: Number(targetValue) || 100,
      unit: unit.trim(), deadline: deadline || null,
    });
    setGoals((prev) => [g, ...prev]);
    setTitle(''); setDescription(''); setTargetValue('100'); setUnit(''); setDeadline('');
    setShowForm(false);
    toast('Meta criada');
  };

  const onProgress = async (goal: Goal, next: number) => {
    const v = Math.max(0, Math.min(goal.target_value, next));
    const updated = await goalsApi.update(goal.id, { current_value: v });
    setGoals((prev) => prev.map((g) => (g.id === goal.id ? updated : g)));
    if (v >= goal.target_value) toast('Meta atingida! 🎉');
  };

  const onDelete = async (goal: Goal) => {
    if (!confirm(`Excluir "${goal.title}"?`)) return;
    await goalsApi.remove(goal.id);
    setGoals((prev) => prev.filter((g) => g.id !== goal.id));
    toast('Meta excluída', 'info');
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-8 py-6 sm:py-10">
      <div className="flex items-end justify-between mb-6 sm:mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text)]">Metas</h1>
          <p className="text-sm text-[var(--text-3)] mt-1">
            {goals.length === 0 ? 'Defina aonde quer chegar.' : `${goals.length} meta${goals.length > 1 ? 's' : ''} em andamento`}
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm((v) => !v)}>
          <Plus size={15} /> Nova meta
        </button>
      </div>

      {showForm && (
        <form onSubmit={onCreate} className="card mb-6 space-y-3 fade-in border-[var(--border-strong)]">
          <input
            className="input font-medium"
            placeholder="Qual é a meta?"
            value={title}
            autoFocus
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setShowForm(false)}
          />
          <textarea
            className="input resize-none"
            placeholder="Contexto ou motivação (opcional)"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[var(--text-3)]">Alvo</label>
              <div className="flex gap-1.5">
                <input
                  type="number" min="1" className="input"
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                />
                <input
                  className="input w-24 shrink-0"
                  placeholder="unidade"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--text-3)]">Prazo</label>
              <input type="date" className="input" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>Cancelar</button>
            <button type="submit" className="btn-primary" disabled={!title.trim()}>Criar meta</button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => <div key={i} className="card h-28 animate-pulse bg-stone-100" />)}
        </div>
      ) : goals.length === 0 ? (
        <div className="text-center py-20 text-[var(--text-3)]">
          <p className="text-4xl mb-3">◎</p>
          <p className="text-[var(--text-2)] font-medium">Nenhuma meta definida.</p>
          <p className="text-sm mt-1">Uma meta bem definida já é meio caminho andado.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {goals.map((g) => {
            const pct = g.target_value > 0 ? (g.current_value / g.target_value) * 100 : 0;
            const dl = g.deadline ? relDeadline(g.deadline) : null;
            const done = pct >= 100;
            return (
              <div key={g.id} className="card group fade-in">
                <div className="flex items-start gap-3 sm:gap-4">
                  <ProgressRing pct={pct} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className={`font-semibold leading-snug ${done ? 'text-emerald-600' : 'text-[var(--text)]'}`}>
                          {g.title}
                          {done && <span className="ml-2 text-sm">🎉</span>}
                        </h3>
                        {g.description && (
                          <p className="text-xs text-[var(--text-3)] mt-0.5">{g.description}</p>
                        )}
                        {dl && (
                          <p className={`text-[10px] mt-1 font-medium ${dl.warn ? 'text-red-500' : 'text-[var(--text-3)]'}`}>
                            {dl.label}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => onDelete(g)}
                        className="btn-danger p-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                        aria-label="Excluir"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 mt-3">
                      <button className="btn-secondary py-1 px-2.5 text-xs"
                        onClick={() => onProgress(g, g.current_value - 1)}>−</button>
                      <button className="btn-secondary py-1 px-2.5 text-xs"
                        onClick={() => onProgress(g, g.current_value + 1)}>+1</button>
                      <div className="flex items-center gap-1 ml-auto text-sm text-[var(--text-2)]">
                        <input
                          type="number"
                          className="input w-20 py-1 text-right"
                          value={g.current_value}
                          onChange={(e) => onProgress(g, Number(e.target.value) || 0)}
                        />
                        <span className="text-[var(--text-3)]">/ {g.target_value}{g.unit ? ` ${g.unit}` : ''}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
