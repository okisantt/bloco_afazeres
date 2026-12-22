import { Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAction, useToast } from '../components/Toast';
import { Badge, Button, Empty, Field, IconButton, LoadError, Loading, Page } from '../components/ui';
import { goalsApi, useList, type Goal } from '../lib/api';
import { relativeDay, useToday } from '../lib/dates';

const percent = (goal: Goal) => Math.min(100, Math.round((goal.current_value / goal.target_value) * 100));

export function GoalsPage() {
  const today = useToday();
  const toast = useToast();
  const act = useAction();
  const { items, loading, error, reload, put, drop } = useList(goalsApi);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const open = items.filter((goal) => percent(goal) < 100).length;

  const setValue = (goal: Goal, value: number) => act(async () => {
    const current_value = Math.max(0, value);
    if (current_value === goal.current_value) return;
    put(await goalsApi.update(goal.id, { current_value }));
    if (current_value >= goal.target_value && goal.current_value < goal.target_value) toast({ text: `Meta atingida: ${goal.title}` });
  });

  const save = (data: Partial<Goal>, id?: number) => act(async () => {
    put(id ? await goalsApi.update(id, data) : await goalsApi.create(data));
    setEditing(null);
    toast({ text: id ? 'Meta atualizada' : 'Meta criada' });
  });

  const remove = (goal: Goal) => act(async () => {
    await goalsApi.remove(goal.id);
    drop(goal.id);
    const { id: _id, created_at: _created, ...copy } = goal;
    toast({ text: 'Meta excluída', undo: () => act(async () => put(await goalsApi.create(copy))) });
  });

  return (
    <Page title="Metas" description={items.length ? `${open} em andamento, ${items.length - open} ${items.length - open === 1 ? 'concluída' : 'concluídas'}` : 'Defina aonde quer chegar.'} action={<Button onClick={() => setEditing('new')}><Plus size={15} aria-hidden /> Nova meta</Button>}>
      {editing === 'new' && <GoalForm onSave={save} onCancel={() => setEditing(null)} />}
      {error ? <LoadError message={error} onRetry={reload} /> : loading ? <Loading /> : items.length === 0 && editing !== 'new' ? (
        <Empty title="Nenhuma meta definida">Escolha algo que dê para medir, como ler 12 livros ou guardar 500 reais.</Empty>
      ) : (
        <ul className="space-y-3">
          {items.map((goal) => {
            const due = goal.deadline ? relativeDay(goal.deadline, today) : null;
            const done = percent(goal) === 100;
            return (
              <li key={goal.id}>
                {editing === goal.id ? <GoalForm goal={goal} onSave={save} onCancel={() => setEditing(null)} /> : (
                  <article className="card enter group flex items-center gap-4 p-4 sm:gap-5 sm:p-5">
                    <Ring value={percent(goal)} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="font-semibold leading-snug">{goal.title}</h2>
                          {goal.description && <p className="mt-0.5 text-xs text-ink-3">{goal.description}</p>}
                        </div>
                        <div className="flex md:opacity-0 md:transition md:group-focus-within:opacity-100 md:group-hover:opacity-100">
                          <IconButton label={`Editar ${goal.title}`} onClick={() => setEditing(goal.id)}><Pencil size={14} /></IconButton>
                          <IconButton label={`Excluir ${goal.title}`} tone="danger" onClick={() => remove(goal)}><Trash2 size={14} /></IconButton>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                        <IconButton label={`Diminuir ${goal.title}`} className="border border-line" onClick={() => setValue(goal, goal.current_value - 1)}><Minus size={14} /></IconButton>
                        <ValueInput key={goal.current_value} goal={goal} onChange={(value) => setValue(goal, value)} />
                        <IconButton label={`Aumentar ${goal.title}`} className="border border-line" onClick={() => setValue(goal, goal.current_value + 1)}><Plus size={14} /></IconButton>
                        <span className="text-ink-3">de {goal.target_value} {goal.unit}</span>
                        <span className="ml-auto">{done ? <Badge tone="good">Concluída</Badge> : due && <Badge tone={due.late ? 'bad' : 'neutral'}>{due.label}</Badge>}</span>
                      </div>
                    </div>
                  </article>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Page>
  );
}

/** Só grava ao sair do campo ou apertar Enter. Antes, digitar "12" salvava 1 e depois 12. */
function ValueInput({ goal, onChange }: { goal: Goal; onChange: (value: number) => void }) {
  const [text, setText] = useState(String(goal.current_value));
  const commit = () => {
    const value = Number(text.replace(',', '.'));
    if (text.trim() && Number.isFinite(value)) onChange(value);
    else setText(String(goal.current_value));
  };
  return <input inputMode="decimal" aria-label={`Valor atual de ${goal.title}`} className="control w-16 py-1.5 text-center font-medium tabular-nums" value={text} onChange={(event) => setText(event.target.value)} onBlur={commit} onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()} />;
}

function Ring({ value }: { value: number }) {
  const radius = 27;
  const length = 2 * Math.PI * radius;
  return (
    <div className="relative grid size-16 shrink-0 place-items-center" role="img" aria-label={`${value}% concluído`}>
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="32" cy="32" r={radius} fill="none" strokeWidth="6" className="stroke-sunken" />
        <circle cx="32" cy="32" r={radius} fill="none" strokeWidth="6" strokeLinecap="round" strokeDasharray={length} strokeDashoffset={length * (1 - value / 100)} className={`transition-[stroke-dashoffset] duration-500 ${value === 100 ? 'stroke-emerald-600' : 'stroke-accent'} ${value === 0 ? 'opacity-0' : ''}`} />
      </svg>
      <span className="text-xs font-semibold tabular-nums">{value}%</span>
    </div>
  );
}

function GoalForm({ goal, onSave, onCancel }: { goal?: Goal; onSave: (data: Partial<Goal>, id?: number) => void; onCancel: () => void }) {
  const [title, setTitle] = useState(goal?.title ?? '');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? '').trim();
    onSave({ title: title.trim(), description: text('description'), target_value: Number(text('target').replace(',', '.')), unit: text('unit'), deadline: text('deadline') || null }, goal?.id);
  }

  return (
    <form onSubmit={submit} onKeyDown={(event) => event.key === 'Escape' && onCancel()} className="card enter mb-5 space-y-3 border-line-strong p-4">
      <input autoFocus className="control font-medium" aria-label="Meta" placeholder="Qual é a meta?" maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} />
      <textarea name="description" rows={2} aria-label="Motivo" className="control resize-none" placeholder="Por que isso importa? (opcional)" defaultValue={goal?.description} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field label="Alvo"><input name="target" inputMode="decimal" className="control text-ink" defaultValue={goal?.target_value ?? 100} /></Field>
        <Field label="Unidade"><input name="unit" className="control text-ink" placeholder="livros" maxLength={30} defaultValue={goal?.unit} /></Field>
        <Field label="Prazo"><input type="date" name="deadline" className="control text-ink" defaultValue={goal?.deadline ?? ''} /></Field>
      </div>
      <div className="flex justify-end gap-2"><Button tone="ghost" onClick={onCancel}>Cancelar</Button><Button type="submit" disabled={!title.trim()}>{goal ? 'Salvar' : 'Criar meta'}</Button></div>
    </form>
  );
}
