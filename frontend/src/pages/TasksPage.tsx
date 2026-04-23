import { FormEvent, useEffect, useState } from 'react';
import { tasksApi, type Task, type Priority } from '../api';

const priorityChip: Record<Priority, string> = {
  baixa: 'bg-ink-100 text-ink-600',
  media: 'bg-amber-100 text-amber-700',
  alta: 'bg-red-100 text-red-700',
};

const priorityLabel: Record<Priority, string> = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta',
};

export function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('media');
  const [dueDate, setDueDate] = useState('');

  const reload = async () => {
    try {
      setTasks(await tasksApi.list());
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
    await tasksApi.create({
      title: title.trim(),
      description: description.trim(),
      priority,
      due_date: dueDate || null,
    });
    setTitle('');
    setDescription('');
    setDueDate('');
    setPriority('media');
    reload();
  };

  const onToggle = async (t: Task) => {
    await tasksApi.update(t.id, { done: !t.done });
    reload();
  };

  const onDelete = async (t: Task) => {
    await tasksApi.remove(t.id);
    reload();
  };

  const pending = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);

  return (
    <div className="max-w-3xl mx-auto px-8 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-ink-900">Tarefas</h1>
        <p className="text-ink-500 mt-1 text-sm">O que precisa sair do papel hoje.</p>
      </header>

      <form onSubmit={onCreate} className="card mb-8 space-y-3">
        <input
          className="input text-base font-medium"
          placeholder="Nova tarefa..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
        />
        <textarea
          className="input"
          placeholder="Descrição (opcional)"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="flex flex-wrap items-center gap-3">
          <select
            className="input w-auto"
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
          >
            <option value="baixa">Prioridade baixa</option>
            <option value="media">Prioridade média</option>
            <option value="alta">Prioridade alta</option>
          </select>
          <input
            type="date"
            className="input w-auto"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          <button type="submit" className="btn-primary ml-auto">
            Adicionar
          </button>
        </div>
      </form>

      {loading && <p className="text-ink-400 text-sm">Carregando...</p>}
      {error && <p className="text-red-600 text-sm">{error}</p>}

      <section className="space-y-2">
        {pending.length === 0 && !loading && (
          <p className="text-ink-400 text-sm italic">Nenhuma tarefa pendente. 🎉</p>
        )}
        {pending.map((t) => (
          <TaskRow key={t.id} task={t} onToggle={onToggle} onDelete={onDelete} />
        ))}
      </section>

      {done.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xs uppercase tracking-wider text-ink-400 font-semibold mb-3">
            Concluídas ({done.length})
          </h2>
          <div className="space-y-2">
            {done.map((t) => (
              <TaskRow key={t.id} task={t} onToggle={onToggle} onDelete={onDelete} />
            ))}
          </div>
        </section>
      )}
    </div>
  );

  function TaskRow({
    task,
    onToggle,
    onDelete,
  }: {
    task: Task;
    onToggle: (t: Task) => void;
    onDelete: (t: Task) => void;
  }) {
    return (
      <div className="card flex items-start gap-3 group">
        <button
          onClick={() => onToggle(task)}
          className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors ${
            task.done
              ? 'bg-ink-800 border-ink-800 text-white'
              : 'border-ink-300 hover:border-ink-500'
          }`}
          aria-label={task.done ? 'Desmarcar' : 'Marcar como concluída'}
        >
          {task.done && <span className="text-[11px]">✓</span>}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`font-medium ${
                task.done ? 'line-through text-ink-400' : 'text-ink-900'
              }`}
            >
              {task.title}
            </span>
            <span className={`chip ${priorityChip[task.priority]}`}>
              {priorityLabel[task.priority]}
            </span>
            {task.due_date && (
              <span className="chip bg-ink-100 text-ink-500">
                {new Date(task.due_date).toLocaleDateString('pt-BR', {
                  day: '2-digit',
                  month: 'short',
                })}
              </span>
            )}
          </div>
          {task.description && (
            <p className="text-sm text-ink-500 mt-1">{task.description}</p>
          )}
        </div>
        <button
          onClick={() => onDelete(task)}
          className="btn-danger opacity-0 group-hover:opacity-100 transition-opacity"
          aria-label="Excluir"
        >
          ✕
        </button>
      </div>
    );
  }
}
