import { Calendar, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAction, useToast } from '../components/Toast';
import { Badge, Button, Checkbox, Chip, Empty, Field, IconButton, LoadError, Loading, Page } from '../components/ui';
import { tasksApi, useList, type Priority, type Task } from '../lib/api';
import { relativeDay, useToday } from '../lib/dates';

const PRIORITIES: Priority[] = ['alta', 'media', 'baixa'];
const LABEL: Record<Priority, string> = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };
const TONE = { alta: 'bad', media: 'warn', baixa: 'neutral' } as const;
type Filter = 'pendentes' | Priority | 'concluidas';
const FILTERS: [Filter, string][] = [['pendentes', 'Pendentes'], ['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa'], ['concluidas', 'Concluídas']];

const matches = (task: Task, filter: Filter) => (filter === 'concluidas' ? task.done : !task.done && (filter === 'pendentes' || task.priority === filter));
const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export function TasksPage() {
  const today = useToday();
  const toast = useToast();
  const act = useAction();
  const { items, loading, error, reload, put, drop } = useList(tasksApi);
  const [filter, setFilter] = useState<Filter>('pendentes');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<number | 'new' | null>(null);

  const visible = items.filter((task) => matches(task, filter) && plain(`${task.title} ${task.description}`).includes(plain(query)));
  const pending = items.filter((task) => !task.done).length;

  const toggle = (task: Task) => act(async () => {
    put(await tasksApi.update(task.id, { done_on: task.done ? null : today }));
    if (!task.done) toast({ text: 'Tarefa concluída', undo: () => act(async () => put(await tasksApi.update(task.id, { done_on: null }))) });
  });

  const remove = (task: Task) => act(async () => {
    await tasksApi.remove(task.id);
    drop(task.id);
    const { title, description, due_date, priority } = task;
    toast({ text: 'Tarefa excluída', undo: () => act(async () => {
      const copy = await tasksApi.create({ title, description, due_date, priority });
      put(task.done_on ? await tasksApi.update(copy.id, { done_on: task.done_on }) : copy);
    }) });
  });

  const save = (data: Partial<Task>, id?: number) => act(async () => {
    put(id ? await tasksApi.update(id, data) : await tasksApi.create(data));
    setEditing(null);
    toast({ text: id ? 'Tarefa atualizada' : 'Tarefa adicionada' });
  });

  return (
    <Page title="Tarefas" description={pending ? `${pending} ${pending === 1 ? 'pendente' : 'pendentes'}` : 'Tudo limpo por aqui.'} action={<Button onClick={() => setEditing('new')}><Plus size={15} aria-hidden /> Nova tarefa</Button>}>
      {editing === 'new' && <TaskForm onSave={save} onCancel={() => setEditing(null)} />}

      <div className="mb-3 flex items-center gap-2 rounded-lg border border-line bg-surface px-3 focus-within:border-line-strong">
        <Search size={15} className="text-ink-3" aria-hidden />
        <input type="search" aria-label="Buscar tarefa" placeholder="Buscar tarefa" value={query} onChange={(event) => setQuery(event.target.value)} className="h-9 flex-1 bg-transparent text-sm placeholder:text-ink-3 focus:outline-none" />
      </div>
      <div role="group" aria-label="Filtrar" className="mb-5 flex gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map(([value, label]) => {
          const count = items.filter((task) => matches(task, value)).length;
          return <Chip key={value} active={filter === value} onClick={() => setFilter(value)}>{label}{count > 0 && <span className="ml-1.5 tabular-nums opacity-65">{count}</span>}</Chip>;
        })}
      </div>

      {error ? <LoadError message={error} onRetry={reload} /> : loading ? <Loading /> : visible.length === 0 ? (
        <Empty title={query ? 'Nenhuma tarefa com esse texto' : filter === 'concluidas' ? 'Nenhuma tarefa concluída ainda' : 'Nenhuma tarefa aqui'} />
      ) : (
        <ul className="space-y-2">
          {visible.map((task) => (
            <li key={task.id}>
              {editing === task.id ? <TaskForm task={task} onSave={save} onCancel={() => setEditing(null)} /> : (
                <article className="card enter group flex items-start gap-3 p-4">
                  <div className="mt-0.5"><Checkbox checked={task.done} label={task.title} onChange={() => toggle(task)} /></div>
                  <div className="min-w-0 flex-1">
                    <h2 className={`text-sm leading-snug ${task.done ? 'text-ink-3 line-through' : ''}`}>{task.title}</h2>
                    {task.description && <p className="mt-0.5 whitespace-pre-line text-xs text-ink-3">{task.description}</p>}
                    <p className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge tone={TONE[task.priority]}>{LABEL[task.priority]}</Badge>
                      {task.done_on ? <Badge tone="good">Feita: {relativeDay(task.done_on, today).label.toLowerCase().replace(' de atraso', ' atrás')}</Badge> : task.due_date && <Due day={task.due_date} today={today} />}
                    </p>
                  </div>
                  <div className="flex md:opacity-0 md:transition md:group-focus-within:opacity-100 md:group-hover:opacity-100">
                    {!task.done && <IconButton label={`Editar ${task.title}`} onClick={() => setEditing(task.id)}><Pencil size={14} /></IconButton>}
                    <IconButton label={`Excluir ${task.title}`} tone="danger" onClick={() => remove(task)}><Trash2 size={14} /></IconButton>
                  </div>
                </article>
              )}
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}

function Due({ day, today }: { day: string; today: string }) {
  const { label, late } = relativeDay(day, today);
  return <Badge tone={late ? 'bad' : 'neutral'}><Calendar size={11} aria-hidden /> {label}</Badge>;
}

function TaskForm({ task, onSave, onCancel }: { task?: Task; onSave: (data: Partial<Task>, id?: number) => void; onCancel: () => void }) {
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'media');
  const [title, setTitle] = useState(task?.title ?? '');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSave({ title: title.trim(), description: String(data.get('description')), due_date: String(data.get('due_date')) || null, priority }, task?.id);
  }

  return (
    <form onSubmit={submit} onKeyDown={(event) => event.key === 'Escape' && onCancel()} className="card enter mb-5 space-y-3 border-line-strong p-4">
      <input autoFocus className="control font-medium" aria-label="Título" placeholder="O que precisa ser feito?" maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} />
      <textarea name="description" rows={2} aria-label="Detalhes" className="control resize-none" placeholder="Detalhes (opcional)" defaultValue={task?.description} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div role="group" aria-label="Prioridade" className="flex gap-1.5">{PRIORITIES.map((value) => <Chip key={value} active={priority === value} onClick={() => setPriority(value)}>{LABEL[value]}</Chip>)}</div>
        <Field label="Prazo"><input type="date" name="due_date" className="control text-ink" defaultValue={task?.due_date ?? ''} /></Field>
      </div>
      <div className="flex justify-end gap-2"><Button tone="ghost" onClick={onCancel}>Cancelar</Button><Button type="submit" disabled={!title.trim()}>{task ? 'Salvar' : 'Adicionar'}</Button></div>
    </form>
  );
}
