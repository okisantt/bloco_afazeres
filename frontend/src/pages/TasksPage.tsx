import { Calendar, Plus, Trash2 } from 'lucide-react';
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { tasksApi, type Priority, type Task } from '../api';
import { useToast } from '../hooks/useToast';

const PRIORITY_LABEL: Record<Priority, string> = { baixa: 'Baixa', media: 'Média', alta: 'Alta' };
const PRIORITY_COLOR: Record<Priority, string> = {
  baixa: 'bg-stone-100 text-stone-600',
  media: 'bg-amber-100 text-amber-700',
  alta: 'bg-red-100 text-red-600',
};
const PRIORITY_DOT: Record<Priority, string> = {
  baixa: 'bg-stone-300',
  media: 'bg-amber-400',
  alta: 'bg-red-400',
};

type Filter = 'todas' | Priority | 'concluidas';

function relDate(iso: string): { label: string; late: boolean } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(iso + 'T00:00:00');
  const diff = Math.round((d.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return { label: 'hoje', late: false };
  if (diff === 1) return { label: 'amanhã', late: false };
  if (diff === -1) return { label: 'ontem', late: true };
  if (diff < 0) return { label: `${Math.abs(diff)}d atrás`, late: true };
  return {
    label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
    late: false,
  };
}

export function TasksPage() {
  const toast = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('todas');

  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('media');
  const [dueDate, setDueDate] = useState('');
  const [showForm, setShowForm] = useState(false);

  const titleRef = useRef<HTMLInputElement>(null);

  const reload = async () => {
    const data = await tasksApi.list().catch(() => null);
    if (data) setTasks(data);
    setLoading(false);
  };

  useEffect(() => { reload(); }, []);
  useEffect(() => {
    if (showForm) titleRef.current?.focus();
  }, [showForm]);

  const onCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const t = await tasksApi.create({ title: title.trim(), priority, due_date: dueDate || null });
    setTasks((prev) => [t, ...prev]);
    setTitle('');
    setDueDate('');
    setPriority('media');
    setShowForm(false);
    toast('Tarefa adicionada');
  };

  const onToggle = async (task: Task) => {
    const updated = await tasksApi.update(task.id, { done: !task.done });
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    if (!task.done) toast('Tarefa concluída ✓');
  };

  const onDelete = async (task: Task) => {
    await tasksApi.remove(task.id);
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    toast('Tarefa excluída', 'info');
  };

  const visible = tasks.filter((t) => {
    if (filter === 'concluidas') return t.done;
    if (filter === 'todas') return !t.done;
    return !t.done && t.priority === filter;
  });

  const counts: Record<Filter, number> = {
    todas: tasks.filter((t) => !t.done).length,
    alta: tasks.filter((t) => !t.done && t.priority === 'alta').length,
    media: tasks.filter((t) => !t.done && t.priority === 'media').length,
    baixa: tasks.filter((t) => !t.done && t.priority === 'baixa').length,
    concluidas: tasks.filter((t) => t.done).length,
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-8 py-6 sm:py-10">
      <div className="flex items-end justify-between mb-6 sm:mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text)]">Tarefas</h1>
          <p className="text-sm text-[var(--text-3)] mt-1">
            {counts.todas === 0 ? 'Tudo limpo por aqui.' : `${counts.todas} pendente${counts.todas > 1 ? 's' : ''}`}
          </p>
        </div>
        <button
          className="btn-primary gap-1.5"
          onClick={() => setShowForm((v) => !v)}
        >
          <Plus size={15} />
          Nova tarefa
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <form
          onSubmit={onCreate}
          className="card mb-6 space-y-3 fade-in border-[var(--border-strong)]"
        >
          <input
            ref={titleRef}
            className="input font-medium"
            placeholder="O que precisa ser feito?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e: KeyboardEvent) => e.key === 'Escape' && setShowForm(false)}
          />
          <div className="flex flex-wrap gap-2 items-center">
            {(['alta', 'media', 'baixa'] as Priority[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriority(p)}
                className={`badge transition-all ${
                  priority === p
                    ? PRIORITY_COLOR[p] + ' ring-1 ring-current'
                    : 'bg-stone-100 text-stone-500 hover:bg-stone-200'
                }`}
              >
                {PRIORITY_LABEL[p]}
              </button>
            ))}
            <input
              type="date"
              className="input w-auto ml-auto"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={!title.trim()}>
              Adicionar
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex gap-1 mb-5 overflow-x-auto">
        {(['todas', 'alta', 'media', 'baixa', 'concluidas'] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-xs rounded-full transition-colors whitespace-nowrap ${
              filter === f
                ? 'bg-[var(--accent)] text-white'
                : 'bg-stone-100 text-[var(--text-2)] hover:bg-stone-200'
            }`}
          >
            {f === 'todas' ? 'Pendentes' : f === 'concluidas' ? 'Concluídas' : PRIORITY_LABEL[f]}
            {counts[f] > 0 && (
              <span className={`ml-1.5 ${filter === f ? 'opacity-70' : 'text-[var(--text-3)]'}`}>
                {counts[f]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card h-14 animate-pulse bg-stone-100" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <p className="text-center py-16 text-[var(--text-3)] text-sm">
          {filter === 'concluidas' ? 'Nenhuma tarefa concluída ainda.' : 'Nenhuma tarefa por aqui.'}
        </p>
      ) : (
        <div className="space-y-2">
          {visible.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              onToggle={onToggle}
              onDelete={onDelete}
              onUpdate={(updated) => setTasks((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function TaskRow({
  task, onToggle, onDelete, onUpdate,
}: {
  task: Task;
  onToggle: (t: Task) => void;
  onDelete: (t: Task) => void;
  onUpdate: (t: Task) => void;
}) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const saveEdit = async () => {
    const trimmed = draft.trim();
    if (!trimmed || trimmed === task.title) { setEditing(false); setDraft(task.title); return; }
    const updated = await tasksApi.update(task.id, { title: trimmed });
    onUpdate(updated);
    toast('Tarefa atualizada');
    setEditing(false);
  };

  const rel = task.due_date ? relDate(task.due_date) : null;

  return (
    <div className="card flex items-start gap-3 group fade-in">
      <button
        onClick={() => onToggle(task)}
        className={`check-anim mt-0.5 w-5 h-5 shrink-0 rounded border-2 flex items-center justify-center ${
          task.done
            ? 'bg-emerald-500 border-emerald-500 text-white'
            : 'border-stone-300 hover:border-stone-500'
        }`}
        aria-label={task.done ? 'Desmarcar' : 'Concluir'}
      >
        {task.done && (
          <svg viewBox="0 0 10 8" width="10" height="8" fill="none">
            <path d="M1 4L3.5 7L9 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          {!editing ? (
            <button
              className={`text-sm text-left leading-snug ${task.done ? 'strike' : 'text-[var(--text)]'} hover:underline decoration-dotted`}
              onClick={() => !task.done && setEditing(true)}
              title={task.done ? '' : 'Clique para editar'}
            >
              {task.title}
            </button>
          ) : (
            <input
              ref={inputRef}
              className="input py-0.5 text-sm"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={saveEdit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveEdit();
                if (e.key === 'Escape') { setEditing(false); setDraft(task.title); }
              }}
            />
          )}
          <span className={`badge text-[10px] ${PRIORITY_COLOR[task.priority]}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${PRIORITY_DOT[task.priority]}`} />
            {PRIORITY_LABEL[task.priority]}
          </span>
        </div>
        {rel && !editing && (
          <div className={`flex items-center gap-1 mt-1 text-[10px] ${rel.late ? 'text-red-500' : 'text-[var(--text-3)]'}`}>
            <Calendar size={10} />
            {rel.label}
          </div>
        )}
      </div>

      <button
        onClick={() => onDelete(task)}
        className="btn-danger p-1 opacity-0 group-hover:opacity-100 transition-opacity"
        aria-label="Excluir"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}
