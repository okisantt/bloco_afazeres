import { Router } from 'express';
import { all, insert, one, run, update, type Db } from '../db.js';
import { HttpError, idOf, taskCreate, taskUpdate } from '../validation.js';

type TaskRow = {
  id: number;
  title: string;
  description: string;
  done: number;
  done_on: string | null;
  due_date: string | null;
  priority: 'baixa' | 'media' | 'alta';
  created_at: string;
};

const toTask = (row: TaskRow) => ({ ...row, done: Boolean(row.done) });

export function tasksRouter(db: Db) {
  const router = Router();

  const find = (id: number) => {
    const row = one<TaskRow>(db, 'SELECT * FROM tasks WHERE id = ?', id);
    if (!row) throw new HttpError(404, 'Tarefa não encontrada.');
    return toTask(row);
  };

  router.get('/', (_req, res) => {
    // Pendentes primeiro: com prazo mais próximo no topo, sem prazo no fim.
    const rows = all<TaskRow>(db, 'SELECT * FROM tasks ORDER BY done, due_date IS NULL, due_date, id DESC');
    res.json(rows.map(toTask));
  });

  router.post('/', (req, res) => {
    const id = insert(db, 'tasks', taskCreate.parse(req.body));
    res.status(201).json(find(id));
  });

  router.patch('/:id', (req, res) => {
    const id = idOf(req);
    find(id);
    const { done_on, ...fields } = taskUpdate.parse(req.body);
    update(db, 'tasks', id, { ...fields, ...(done_on === undefined ? {} : { done_on, done: done_on ? 1 : 0 }) });
    res.json(find(id));
  });

  router.delete('/:id', (req, res) => {
    if (run(db, 'DELETE FROM tasks WHERE id = ?', idOf(req)).changes === 0) throw new HttpError(404, 'Tarefa não encontrada.');
    res.status(204).end();
  });

  return router;
}
