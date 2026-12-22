import { Flame, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAction, useToast } from '../components/Toast';
import { Badge, Button, Chip, Empty, IconButton, LoadError, Loading, Page } from '../components/ui';
import { habitsApi, useList, type Habit } from '../lib/api';
import { addDays, dayNumber, lastDays, lastWeeks, shortDate, useToday, weekday } from '../lib/dates';
import { isDone, streak, streakLabel } from '../lib/streak';

export function HabitsPage() {
  const today = useToday();
  const toast = useToast();
  const act = useAction();
  const { items, loading, error, reload, put, drop } = useList(habitsApi);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const doneCount = items.filter((habit) => isDone(habit, today)).length;

  const toggle = (habit: Habit, day: string) => act(async () => put(await habitsApi.check(habit.id, day, !habit.checkins.includes(day))));

  /** Semana já marcada: desmarcar tira todos os registros dela. */
  const toggleWeek = (habit: Habit, start: string) => act(async () => {
    const inWeek = habit.checkins.filter((day) => day >= start && day <= addDays(start, 6));
    if (inWeek.length === 0) return put(await habitsApi.check(habit.id, addDays(start, 6) > today ? today : start, true));
    let latest = habit;
    for (const day of inWeek) latest = await habitsApi.check(habit.id, day, false);
    put(latest);
  });

  const save = (data: Partial<Habit>, id?: number) => act(async () => {
    put(id ? await habitsApi.update(id, data) : await habitsApi.create(data));
    setEditing(null);
    toast({ text: id ? 'Hábito atualizado' : 'Hábito criado' });
  });

  const remove = (habit: Habit) => act(async () => {
    if (!confirm(`Excluir "${habit.title}" e o histórico de ${habit.checkins.length} registros?`)) return;
    await habitsApi.remove(habit.id);
    drop(habit.id);
    toast({ text: 'Hábito excluído' });
  });

  return (
    <Page title="Hábitos" description={items.length ? (doneCount === items.length ? 'Todos em dia.' : `${doneCount} de ${items.length} em dia`) : 'Pequenos passos, todos os dias.'} action={<Button onClick={() => setEditing('new')}><Plus size={15} aria-hidden /> Novo hábito</Button>}>
      {editing === 'new' && <HabitForm onSave={save} onCancel={() => setEditing(null)} />}
      {error ? <LoadError message={error} onRetry={reload} /> : loading ? <Loading /> : items.length === 0 && editing !== 'new' ? (
        <Empty title="Nenhum hábito ainda">Comece pequeno, com uma coisa de cada vez.</Empty>
      ) : (
        <ul className="space-y-4">
          {items.map((habit) => {
            const count = streak(habit, today);
            return (
              <li key={habit.id}>
                {editing === habit.id ? <HabitForm habit={habit} onSave={save} onCancel={() => setEditing(null)} /> : (
                  <article className="card enter group p-4 sm:p-5">
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div>
                        <h2 className="flex flex-wrap items-center gap-2 font-semibold">{habit.title}
                          {habit.frequency === 'weekly' && <Badge>Semanal</Badge>}
                          {count > 1 && <Badge tone="warn"><Flame size={11} aria-hidden /> {streakLabel(habit, count)}</Badge>}
                        </h2>
                        {habit.description && <p className="mt-0.5 text-xs text-ink-3">{habit.description}</p>}
                      </div>
                      <div className="flex md:opacity-0 md:transition md:group-focus-within:opacity-100 md:group-hover:opacity-100">
                        <IconButton label={`Editar ${habit.title}`} onClick={() => setEditing(habit.id)}><Pencil size={14} /></IconButton>
                        <IconButton label={`Excluir ${habit.title}`} tone="danger" onClick={() => remove(habit)}><Trash2 size={14} /></IconButton>
                      </div>
                    </div>
                    {habit.frequency === 'weekly' ? <Weeks habit={habit} today={today} onToggle={(start) => toggleWeek(habit, start)} /> : <Days habit={habit} today={today} onToggle={(day) => toggle(habit, day)} />}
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

const CELL = 'flex flex-col items-center gap-0.5 rounded-lg bg-sunken py-2 text-[11px] text-ink-3 transition hover:text-ink aria-pressed:bg-accent aria-pressed:text-on-accent data-now:ring-2 data-now:ring-line-strong';

function Days({ habit, today, onToggle }: { habit: Habit; today: string; onToggle: (day: string) => void }) {
  const month = lastDays(today, 28);
  const done = new Set(habit.checkins);
  return (
    <>
      <div className="grid grid-cols-7 gap-1.5">
        {month.slice(-7).map((day) => (
          <button key={day} type="button" aria-pressed={done.has(day)} aria-label={`${habit.title}, ${shortDate(day)}`} data-now={day === today || undefined} className={CELL} onClick={() => onToggle(day)}>
            <strong className="text-sm font-semibold tabular-nums">{dayNumber(day)}</strong>{weekday(day)}
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <div className="flex flex-1 gap-0.5" aria-hidden>{month.map((day) => <span key={day} className={`h-2 flex-1 rounded-sm ${done.has(day) ? 'bg-accent' : 'bg-sunken'}`} />)}</div>
        <span className="text-xs tabular-nums text-ink-3">{month.filter((day) => done.has(day)).length} dos últimos 28 dias</span>
      </div>
    </>
  );
}

function Weeks({ habit, today, onToggle }: { habit: Habit; today: string; onToggle: (start: string) => void }) {
  const weeks = lastWeeks(today, 7);
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {weeks.map((start, index) => {
        const done = habit.checkins.some((day) => day >= start && day <= addDays(start, 6));
        return (
          <button key={start} type="button" aria-pressed={done} aria-label={`${habit.title}, semana de ${shortDate(start)}`} data-now={index === weeks.length - 1 || undefined} className={CELL} onClick={() => onToggle(start)}>
            <strong className="text-sm font-semibold tabular-nums">{dayNumber(start)}</strong>{shortDate(start).replace(/^\d+ de /, '')}
          </button>
        );
      })}
    </div>
  );
}

function HabitForm({ habit, onSave, onCancel }: { habit?: Habit; onSave: (data: Partial<Habit>, id?: number) => void; onCancel: () => void }) {
  const [title, setTitle] = useState(habit?.title ?? '');
  const [frequency, setFrequency] = useState<Habit['frequency']>(habit?.frequency ?? 'daily');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave({ title: title.trim(), description: String(new FormData(event.currentTarget).get('description')), frequency }, habit?.id);
  }

  return (
    <form onSubmit={submit} onKeyDown={(event) => event.key === 'Escape' && onCancel()} className="card enter mb-5 space-y-3 border-line-strong p-4">
      <input autoFocus className="control font-medium" aria-label="Hábito" placeholder="Ler 15 minutos" maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} />
      <input name="description" aria-label="Detalhes" className="control" placeholder="Detalhes (opcional)" defaultValue={habit?.description} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Frequência" className="flex gap-1.5"><Chip active={frequency === 'daily'} onClick={() => setFrequency('daily')}>Todo dia</Chip><Chip active={frequency === 'weekly'} onClick={() => setFrequency('weekly')}>Toda semana</Chip></div>
        <div className="flex gap-2"><Button tone="ghost" onClick={onCancel}>Cancelar</Button><Button type="submit" disabled={!title.trim()}>{habit ? 'Salvar' : 'Criar hábito'}</Button></div>
      </div>
    </form>
  );
}
