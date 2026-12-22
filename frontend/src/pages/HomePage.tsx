import { CircleAlert, Flame } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useAction } from '../components/Toast';
import { Checkbox, Empty, LoadError, Loading, Page } from '../components/ui';
import { goalsApi, habitsApi, tasksApi, useList, type Habit, type Task } from '../lib/api';
import { longDate, relativeDay, useToday } from '../lib/dates';
import { isDone, streak, streakLabel } from '../lib/streak';

const RANK = { alta: 0, media: 1, baixa: 2 } as const;
const DOT = { alta: 'bg-red-500', media: 'bg-amber-500', baixa: 'bg-line-strong' } as const;

function greeting() {
  const hour = new Date().getHours();
  return hour < 5 ? 'Boa madrugada' : hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
}

export function HomePage() {
  const today = useToday();
  const act = useAction();
  const tasks = useList(tasksApi);
  const goals = useList(goalsApi);
  const habits = useList(habitsApi);

  const error = tasks.error ?? goals.error ?? habits.error;
  const loading = tasks.loading || goals.loading || habits.loading;
  const pending = tasks.items.filter((task) => !task.done);
  const late = pending.filter((task) => task.due_date && task.due_date < today).length;
  const doneToday = tasks.items.filter((task) => task.done_on === today);
  const habitsDone = habits.items.filter((habit) => isDone(habit, today)).length;
  const openGoals = goals.items.filter((goal) => goal.current_value < goal.target_value);
  // Atrasadas e de hoje primeiro, depois por prioridade.
  const urgent = (task: Task) => (task.due_date && task.due_date <= today ? 0 : 1);
  const next = [...pending].sort((a, b) => urgent(a) - urgent(b) || RANK[a.priority] - RANK[b.priority]).slice(0, 5);

  const toggleTask = (task: Task) => act(async () => tasks.put(await tasksApi.update(task.id, { done_on: task.done ? null : today })));
  const toggleHabit = (habit: Habit) => act(async () => habits.put(await habitsApi.check(habit.id, today, !habit.checkins.includes(today))));

  if (error) return <Page title={greeting()} description={longDate(today)}><LoadError message={error} onRetry={() => { tasks.reload(); goals.reload(); habits.reload(); }} /></Page>;
  if (loading) return <Page title={greeting()} description={longDate(today)}><Loading /></Page>;

  return (
    <Page title={greeting()} description={longDate(today)}>
      <div className="mb-8 grid grid-cols-3 gap-2 sm:gap-3">
        <Stat to="/tarefas" value={pending.length} label={pending.length === 1 ? 'pendente' : 'pendentes'} detail={`${doneToday.length} ${doneToday.length === 1 ? 'feita' : 'feitas'} hoje`} />
        <Stat to="/habitos" value={`${habitsDone}/${habits.items.length}`} label="hábitos em dia" detail={habits.items.length > 0 && habitsDone === habits.items.length ? 'Tudo feito' : 'no período'} />
        <Stat to="/metas" value={openGoals.length} label={openGoals.length === 1 ? 'meta aberta' : 'metas abertas'} detail={`${goals.items.length - openGoals.length} ${goals.items.length - openGoals.length === 1 ? 'concluída' : 'concluídas'}`} />
      </div>

      {late > 0 && (
        <Link to="/tarefas" className="mb-8 flex items-center gap-2.5 rounded-xl bg-bad-soft px-4 py-3 text-sm font-medium text-bad">
          <CircleAlert size={16} aria-hidden /> {late === 1 ? '1 tarefa atrasada' : `${late} tarefas atrasadas`}
        </Link>
      )}

      {habits.items.length > 0 && (
        <Block title="Hábitos" to="/habitos">
          {habits.items.map((habit) => {
            const count = streak(habit, today);
            const done = isDone(habit, today);
            return (
              <li key={habit.id} className="flex items-center gap-3 px-4 py-3">
                <Checkbox round checked={done} label={`${habit.title}, ${habit.frequency === 'weekly' ? 'nesta semana' : 'hoje'}`} onChange={() => toggleHabit(habit)} />
                <span className={`flex-1 text-sm ${done ? 'text-ink-3' : ''}`}>{habit.title}</span>
                {count > 1 && <span className="flex items-center gap-1 text-xs font-medium text-warn"><Flame size={13} aria-hidden /> {streakLabel(habit, count)}</span>}
              </li>
            );
          })}
        </Block>
      )}

      {(next.length > 0 || doneToday.length > 0) && (
        <Block title="Para fazer" to="/tarefas">
          {[...next, ...doneToday.slice(0, 3)].map((task) => {
            const due = task.due_date ? relativeDay(task.due_date, today) : null;
            return (
              <li key={task.id} className="flex items-center gap-3 px-4 py-3">
                <Checkbox checked={task.done} label={task.title} onChange={() => toggleTask(task)} />
                <span className={`flex-1 text-sm ${task.done ? 'text-ink-3 line-through' : ''}`}>{task.title}</span>
                {!task.done && due && <span className={`text-xs ${due.late ? 'font-medium text-bad' : 'text-ink-3'}`}>{due.label}</span>}
                {!task.done && <span role="img" aria-label={`Prioridade ${task.priority}`} title={`Prioridade ${task.priority}`} className={`size-2 rounded-full ${DOT[task.priority]}`} />}
              </li>
            );
          })}
        </Block>
      )}

      {openGoals.length > 0 && (
        <Block title="Metas" to="/metas">
          {openGoals.slice(0, 3).map((goal) => (
            <li key={goal.id} className="px-4 py-3">
              <div className="mb-2 flex justify-between gap-4 text-sm"><span>{goal.title}</span><span className="tabular-nums text-ink-3">{goal.current_value}/{goal.target_value} {goal.unit}</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-sunken"><div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${Math.min(100, (goal.current_value / goal.target_value) * 100)}%` }} /></div>
            </li>
          ))}
        </Block>
      )}

      {tasks.items.length + goals.items.length + habits.items.length === 0 && (
        <Empty title="Começar é o mais difícil">Adicione uma tarefa, uma meta ou um hábito pelo menu.</Empty>
      )}
    </Page>
  );
}

function Stat({ to, value, label, detail }: { to: string; value: number | string; label: string; detail: string }) {
  return (
    <Link to={to} className="card p-4 transition hover:border-line-strong">
      <strong className="block text-2xl font-bold tabular-nums leading-none">{value}</strong>
      <span className="mt-1.5 block text-xs text-ink-2">{label}</span>
      <span className="block text-xs text-ink-3">{detail}</span>
    </Link>
  );
}

function Block({ title, to, children }: { title: string; to: string; children: ReactNode }) {
  return (
    <section className="mb-8">
      <div className="mb-2 flex items-baseline justify-between"><h2 className="font-semibold">{title}</h2><Link to={to} className="text-xs text-ink-3 hover:text-ink hover:underline">Ver tudo</Link></div>
      <ul className="card divide-y divide-line">{children}</ul>
    </section>
  );
}
