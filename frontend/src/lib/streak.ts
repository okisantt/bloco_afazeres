import type { Habit } from './api';
import { addDays, weekStart } from './dates';

/**
 * Sequência atual. Hoje (ou esta semana) ainda em aberto não quebra a sequência:
 * ela só zera quando o período termina sem registro.
 */
export function streak(habit: Pick<Habit, 'frequency' | 'checkins'>, today: string) {
  const weekly = habit.frequency === 'weekly';
  const done = new Set(weekly ? habit.checkins.map(weekStart) : habit.checkins);
  const step = weekly ? -7 : -1;
  let cursor = weekly ? weekStart(today) : today;
  if (!done.has(cursor)) cursor = addDays(cursor, step);
  let count = 0;
  while (done.has(cursor)) {
    count++;
    cursor = addDays(cursor, step);
  }
  return count;
}

/** Feito no período atual: hoje, ou em qualquer dia desta semana para hábitos semanais. */
export function isDone(habit: Pick<Habit, 'frequency' | 'checkins'>, today: string) {
  if (habit.frequency === 'daily') return habit.checkins.includes(today);
  const start = weekStart(today);
  return habit.checkins.some((day) => day >= start && day <= today);
}

export const streakLabel = (habit: Pick<Habit, 'frequency'>, count: number) =>
  habit.frequency === 'weekly' ? `${count} ${count === 1 ? 'semana' : 'semanas'}` : `${count} ${count === 1 ? 'dia' : 'dias'}`;
