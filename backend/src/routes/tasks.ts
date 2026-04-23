import { Router } from 'express';
import { db } from '../db.js';

export const tasksRouter = Router();

type TaskRow = {
  id: number;
  title: string;
  description: string;
  done: number;
  due_date: string | null;
  priority: 'baixa' | 'media' | 'alta';
  created_at: string;
};

const toTask = (row: TaskRow) => ({
  ...row,
  done: !!row.done,
});

tasksRouter.get('/', (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM tasks ORDER BY done ASC, created_at DESC')
    .all() as TaskRow[];
  res.json(rows.map(toTask));
});

tasksRouter.post('/', (req, res) => {
  const { title, description = '', due_date = null, priority = 'media' } = req.body ?? {};
  if (!title || typeof title !== 'string') {
    return res.status(400).json({ error: 'title é obrigatório' });
  }
  const info = db
    .prepare(
      'INSERT INTO tasks (title, description, due_date, priority) VALUES (?, ?, ?, ?)',
    )
    .run(title.trim(), description, due_date, priority);
  const row = db
    .prepare('SELECT * FROM tasks WHERE id = ?')
    .get(info.lastInsertRowid) as TaskRow;
  res.status(201).json(toTask(row));
});

tasksRouter.patch('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as TaskRow | undefined;
  if (!existing) return res.status(404).json({ error: 'tarefa não encontrada' });

  const { title, description, done, due_date, priority } = req.body ?? {};
  db.prepare(
    `UPDATE tasks SET
       title       = COALESCE(?, title),
       description = COALESCE(?, description),
       done        = COALESCE(?, done),
       due_date    = COALESCE(?, due_date),
       priority    = COALESCE(?, priority)
     WHERE id = ?`,
  ).run(
    title ?? null,
    description ?? null,
    typeof done === 'boolean' ? (done ? 1 : 0) : null,
    due_date ?? null,
    priority ?? null,
    id,
  );

  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as TaskRow;
  res.json(toTask(row));
});

tasksRouter.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'tarefa não encontrada' });
  res.status(204).end();
});
