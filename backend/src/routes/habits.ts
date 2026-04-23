import { Router } from 'express';
import { db } from '../db.js';

export const habitsRouter = Router();

type HabitRow = {
  id: number;
  title: string;
  description: string;
  frequency: 'daily' | 'weekly';
  created_at: string;
};

type CheckinRow = { habit_id: number; date: string };

const isoDate = (d: string | Date) => {
  const dt = typeof d === 'string' ? new Date(d + 'T00:00:00Z') : d;
  return dt.toISOString().slice(0, 10);
};

const isValidDate = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

habitsRouter.get('/', (_req, res) => {
  const habits = db
    .prepare('SELECT * FROM habits ORDER BY created_at DESC')
    .all() as HabitRow[];
  const checkins = db
    .prepare('SELECT habit_id, date FROM habit_checkins ORDER BY date DESC')
    .all() as CheckinRow[];

  const byHabit = new Map<number, string[]>();
  for (const c of checkins) {
    if (!byHabit.has(c.habit_id)) byHabit.set(c.habit_id, []);
    byHabit.get(c.habit_id)!.push(c.date);
  }

  res.json(
    habits.map((h) => ({
      ...h,
      checkins: byHabit.get(h.id) ?? [],
    })),
  );
});

habitsRouter.post('/', (req, res) => {
  const { title, description = '', frequency = 'daily' } = req.body ?? {};
  if (!title || typeof title !== 'string') {
    return res.status(400).json({ error: 'title é obrigatório' });
  }
  if (frequency !== 'daily' && frequency !== 'weekly') {
    return res.status(400).json({ error: 'frequency deve ser daily ou weekly' });
  }
  const info = db
    .prepare('INSERT INTO habits (title, description, frequency) VALUES (?, ?, ?)')
    .run(title.trim(), description, frequency);
  const row = db.prepare('SELECT * FROM habits WHERE id = ?').get(info.lastInsertRowid) as HabitRow;
  res.status(201).json({ ...row, checkins: [] });
});

habitsRouter.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM habits WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'hábito não encontrado' });
  res.status(204).end();
});

habitsRouter.post('/:id/checkins', (req, res) => {
  const habitId = Number(req.params.id);
  const habit = db.prepare('SELECT id FROM habits WHERE id = ?').get(habitId);
  if (!habit) return res.status(404).json({ error: 'hábito não encontrado' });

  const rawDate = req.body?.date ?? isoDate(new Date());
  if (!isValidDate(rawDate)) {
    return res.status(400).json({ error: 'date deve estar em YYYY-MM-DD' });
  }

  try {
    db.prepare('INSERT INTO habit_checkins (habit_id, date) VALUES (?, ?)').run(habitId, rawDate);
  } catch (err: any) {
    if (String(err?.code).includes('SQLITE_CONSTRAINT')) {
      return res.status(409).json({ error: 'check-in já registrado para essa data' });
    }
    throw err;
  }

  res.status(201).json({ habit_id: habitId, date: rawDate });
});

habitsRouter.delete('/:id/checkins/:date', (req, res) => {
  const habitId = Number(req.params.id);
  const { date } = req.params;
  if (!isValidDate(date)) {
    return res.status(400).json({ error: 'date inválida' });
  }
  const info = db
    .prepare('DELETE FROM habit_checkins WHERE habit_id = ? AND date = ?')
    .run(habitId, date);
  if (info.changes === 0) return res.status(404).json({ error: 'check-in não encontrado' });
  res.status(204).end();
});
