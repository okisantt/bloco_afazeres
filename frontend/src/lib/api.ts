import { useCallback, useEffect, useState } from 'react';

export type Priority = 'baixa' | 'media' | 'alta';
export type Task = { id: number; title: string; description: string; done: boolean; done_on: string | null; due_date: string | null; priority: Priority; created_at: string };
export type Goal = { id: number; title: string; description: string; target_value: number; current_value: number; unit: string; deadline: string | null; created_at: string };
export type Habit = { id: number; title: string; description: string; frequency: 'daily' | 'weekly'; created_at: string; checkins: string[] };

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new Error('Não consegui falar com o servidor. Confira se ele está rodando.');
  }
  const data = response.status === 204 ? undefined : await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? 'Não consegui falar com o servidor. Confira se ele está rodando.');
  return data as T;
}

function resource<T>(path: string) {
  return {
    list: () => request<T[]>('GET', path),
    create: (data: Partial<T>) => request<T>('POST', path, data),
    update: (id: number, data: Partial<T>) => request<T>('PATCH', `${path}/${id}`, data),
    remove: (id: number) => request<void>('DELETE', `${path}/${id}`),
  };
}

export const tasksApi = resource<Task>('/tasks');
export const goalsApi = resource<Goal>('/goals');
export const habitsApi = {
  ...resource<Habit>('/habits'),
  check: (id: number, day: string, on: boolean) => request<Habit>(on ? 'PUT' : 'DELETE', `/habits/${id}/checkins/${day}`),
};

type Item = { id: number };

/** Lista do servidor com estado de carregamento e erro. As telas só trocam o item que mudou. */
export function useList<T extends Item>(api: { list: () => Promise<T[]> }) {
  const [items, setItems] = useState<T[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | string>('loading');

  const load = useCallback(() => {
    api.list().then((data) => { setItems(data); setStatus('ready'); }, (error: Error) => setStatus(error.message));
  }, [api]);
  useEffect(load, [load]);

  return {
    items,
    loading: status === 'loading',
    error: status === 'loading' || status === 'ready' ? null : status,
    reload: load,
    put: (item: T) => setItems((list) => (list.some(({ id }) => id === item.id) ? list.map((other) => (other.id === item.id ? item : other)) : [item, ...list])),
    drop: (id: number) => setItems((list) => list.filter((item) => item.id !== id)),
  };
}
