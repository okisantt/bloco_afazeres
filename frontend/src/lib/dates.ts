import { useEffect, useState } from 'react';

/**
 * Datas são sempre texto AAAA-MM-DD no fuso de quem usa. Com toISOString() o dia viraria
 * às 21h no Brasil, e um hábito marcado à noite cairia no dia seguinte.
 */
export function toDay(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const parse = (day: string) => new Date(`${day}T12:00:00`);

export function addDays(day: string, amount: number) {
  const date = parse(day);
  date.setDate(date.getDate() + amount);
  return toDay(date);
}

/** Diferença em dias, sem se perder em horário de verão (as duas pontas ficam ao meio-dia). */
export const daysBetween = (from: string, to: string) => Math.round((parse(to).getTime() - parse(from).getTime()) / 86_400_000);

/** Segunda-feira da semana do dia informado. */
export const weekStart = (day: string) => addDays(day, -((parse(day).getDay() + 6) % 7));

export const lastDays = (today: string, count: number) => Array.from({ length: count }, (_, index) => addDays(today, index - count + 1));
export const lastWeeks = (today: string, count: number) => Array.from({ length: count }, (_, index) => addDays(weekStart(today), (index - count + 1) * 7));

export const weekday = (day: string) => parse(day).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
export const dayNumber = (day: string) => Number(day.slice(8));
export const shortDate = (day: string) => parse(day).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
export const longDate = (day: string) => {
  const text = parse(day).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return text[0].toUpperCase() + text.slice(1);
};

export function relativeDay(day: string, today: string): { label: string; late: boolean } {
  const diff = daysBetween(today, day);
  if (diff === 0) return { label: 'Hoje', late: false };
  if (diff === 1) return { label: 'Amanhã', late: false };
  if (diff === -1) return { label: 'Ontem', late: true };
  if (diff < 0) return { label: `${-diff} dias de atraso`, late: true };
  return { label: diff < 7 ? `Em ${diff} dias` : shortDate(day), late: false };
}

/** O dia de hoje, que se atualiza sozinho se a página ficar aberta de um dia para o outro. */
export function useToday() {
  const [today, setToday] = useState(() => toDay(new Date()));
  useEffect(() => {
    const check = () => setToday(toDay(new Date()));
    const timer = setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, []);
  return today;
}
