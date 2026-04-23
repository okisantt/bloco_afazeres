import { Router } from 'express';
import { db } from '../db.js';

export const goalsRouter = Router();

type GoalRow = {
  id: number;
  title: string;
  description: string;
  target_value: number;
  current_value: number;
  unit: string;
  deadline: string | null;
  created_at: string;
};

goalsRouter.get('/', (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM goals ORDER BY created_at DESC')
    .all() as GoalRow[];
  res.json(rows);
});

goalsRouter.post('/', (req, res) => {
  const {
    title,
    description = '',
    target_value = 100,
    current_value = 0,
    unit = '',
    deadline = null,
  } = req.body ?? {};
  if (!title || typeof title !== 'string') {
    return res.status(400).json({ error: 'title é obrigatório' });
  }
  const info = db
    .prepare(
      `INSERT INTO goals (title, description, target_value, current_value, unit, deadline)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(title.trim(), description, Number(target_value), Number(current_value), unit, deadline);
  const row = db.prepare('SELECT * FROM goals WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(row);
});

goalsRouter.patch('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM goals WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'meta não encontrada' });

  const { title, description, target_value, current_value, unit, deadline } = req.body ?? {};
  db.prepare(
    `UPDATE goals SET
       title         = COALESCE(?, title),
       description   = COALESCE(?, description),
       target_value  = COALESCE(?, target_value),
       current_value = COALESCE(?, current_value),
       unit          = COALESCE(?, unit),
       deadline      = COALESCE(?, deadline)
     WHERE id = ?`,
  ).run(
    title ?? null,
    description ?? null,
    target_value != null ? Number(target_value) : null,
    current_value != null ? Number(current_value) : null,
    unit ?? null,
    deadline ?? null,
    id,
  );

  const row = db.prepare('SELECT * FROM goals WHERE id = ?').get(id);
  res.json(row);
});

goalsRouter.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM goals WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'meta não encontrada' });
  res.status(204).end();
});
