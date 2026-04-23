const BASE = '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    const message = await res.text().catch(() => res.statusText);
    throw new Error(message || `Erro ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// ---------- Tarefas ----------
export type Priority = 'baixa' | 'media' | 'alta';

export type Task = {
  id: number;
  title: string;
  description: string;
  done: boolean;
  due_date: string | null;
  priority: Priority;
  created_at: string;
};

export const tasksApi = {
  list: () => request<Task[]>('/tasks'),
  create: (data: Partial<Task> & { title: string }) =>
    request<Task>('/tasks', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Task>) =>
    request<Task>(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  remove: (id: number) => request<void>(`/tasks/${id}`, { method: 'DELETE' }),
};

// ---------- Metas ----------
export type Goal = {
  id: number;
  title: string;
  description: string;
  target_value: number;
  current_value: number;
  unit: string;
  deadline: string | null;
  created_at: string;
};

export const goalsApi = {
  list: () => request<Goal[]>('/goals'),
  create: (data: Partial<Goal> & { title: string }) =>
    request<Goal>('/goals', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Goal>) =>
    request<Goal>(`/goals/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  remove: (id: number) => request<void>(`/goals/${id}`, { method: 'DELETE' }),
};

// ---------- Hábitos ----------
export type Habit = {
  id: number;
  title: string;
  description: string;
  frequency: 'daily' | 'weekly';
  created_at: string;
  checkins: string[];
};

export const habitsApi = {
  list: () => request<Habit[]>('/habits'),
  create: (data: Partial<Habit> & { title: string }) =>
    request<Habit>('/habits', { method: 'POST', body: JSON.stringify(data) }),
  remove: (id: number) => request<void>(`/habits/${id}`, { method: 'DELETE' }),
  checkIn: (id: number, date: string) =>
    request<{ habit_id: number; date: string }>(`/habits/${id}/checkins`, {
      method: 'POST',
      body: JSON.stringify({ date }),
    }),
  uncheck: (id: number, date: string) =>
    request<void>(`/habits/${id}/checkins/${date}`, { method: 'DELETE' }),
};
