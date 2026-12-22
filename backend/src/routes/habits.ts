import { Router } from 'express';
import { all, insert, one, run, update, type Db } from '../db.js';
import { day, habitCreate, habitUpdate, HttpError, idOf } from '../validation.js';

type HabitRow = { id: number; title: string; description: string; frequency: 'daily' | 'weekly'; created_at: string };

export function habitsRouter(db: Db) {
  const router = Router();

  const find = (id: number) => {
    const row = one<HabitRow>(db, 'SELECT * FROM habits WHERE id = ?', id);
    if (!row) throw new HttpError(404, 'Hábito não encontrado.');
    const checkins = all<{ date: string }>(db, 'SELECT date FROM habit_checkins WHERE habit_id = ? ORDER BY date DESC', id);
    return { ...row, checkins: checkins.map(({ date }) => date) };
  };

  router.get('/', (_req, res) => {
    res.json(all<{ id: number }>(db, 'SELECT id FROM habits ORDER BY id').map(({ id }) => find(id)));
  });

  router.post('/', (req, res) => {
    res.status(201).json(find(insert(db, 'habits', habitCreate.parse(req.body))));
  });

  router.patch('/:id', (req, res) => {
    const id = idOf(req);
    find(id);
    update(db, 'habits', id, habitUpdate.parse(req.body));
    res.json(find(id));
  });

  router.delete('/:id', (req, res) => {
    if (run(db, 'DELETE FROM habits WHERE id = ?', idOf(req)).changes === 0) throw new HttpError(404, 'Hábito não encontrado.');
    res.status(204).end();
  });

  // Marcar e desmarcar são idempotentes: clicar duas vezes rápido não vira erro.
  router.put('/:id/checkins/:date', (req, res) => {
    const id = idOf(req);
    find(id);
    run(db, 'INSERT INTO habit_checkins (habit_id, date) VALUES (?, ?) ON CONFLICT DO NOTHING', id, day.parse(req.params.date));
    res.json(find(id));
  });

  router.delete('/:id/checkins/:date', (req, res) => {
    const id = idOf(req);
    find(id);
    run(db, 'DELETE FROM habit_checkins WHERE habit_id = ? AND date = ?', id, day.parse(req.params.date));
    res.json(find(id));
  });

  return router;
}
