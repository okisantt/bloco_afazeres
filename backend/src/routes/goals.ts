import { Router } from 'express';
import { all, insert, one, run, update, type Db } from '../db.js';
import { goalCreate, goalUpdate, HttpError, idOf } from '../validation.js';

export function goalsRouter(db: Db) {
  const router = Router();

  const find = (id: number) => {
    const row = one(db, 'SELECT * FROM goals WHERE id = ?', id);
    if (!row) throw new HttpError(404, 'Meta não encontrada.');
    return row;
  };

  router.get('/', (_req, res) => {
    res.json(all(db, 'SELECT * FROM goals ORDER BY current_value >= target_value, deadline IS NULL, deadline, id DESC'));
  });

  router.post('/', (req, res) => {
    res.status(201).json(find(insert(db, 'goals', goalCreate.parse(req.body))));
  });

  router.patch('/:id', (req, res) => {
    const id = idOf(req);
    find(id);
    update(db, 'goals', id, goalUpdate.parse(req.body));
    res.json(find(id));
  });

  router.delete('/:id', (req, res) => {
    if (run(db, 'DELETE FROM goals WHERE id = ?', idOf(req)).changes === 0) throw new HttpError(404, 'Meta não encontrada.');
    res.status(204).end();
  });

  return router;
}
