import express, { type NextFunction, type Request, type Response } from 'express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ZodError } from 'zod';
import type { Db } from './db.js';
import { goalsRouter } from './routes/goals.js';
import { habitsRouter } from './routes/habits.js';
import { tasksRouter } from './routes/tasks.js';
import { HttpError } from './validation.js';

const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

export function createApp(db: Db, siteDir?: string) {
  const app = express();
  app.disable('x-powered-by');

  // A API não tem senha porque só atende o próprio computador. Conferir o Host impede que um
  // site aberto no navegador chegue nela apontando um domínio para 127.0.0.1 (DNS rebinding).
  // Sem cabeçalhos CORS, o navegador também não deixa outro site ler ou gravar nada.
  app.use((req, _res, next) => {
    if (!LOCAL_HOST.test(req.headers.host ?? '')) throw new HttpError(403, 'Acesso permitido só neste computador.');
    next();
  });

  app.use(express.json({ limit: '100kb' }));
  app.get('/api/health', (_req, res) => { res.json({ ok: true }); });
  app.use('/api/tasks', tasksRouter(db));
  app.use('/api/goals', goalsRouter(db));
  app.use('/api/habits', habitsRouter(db));
  app.use('/api', () => { throw new HttpError(404, 'Endereço não encontrado.'); });

  // Depois do build, o mesmo processo entrega a interface.
  if (siteDir && existsSync(join(siteDir, 'index.html'))) {
    app.use(express.static(siteDir));
    app.get('/{*path}', (_req, res) => { res.sendFile(join(siteDir, 'index.html')); });
  }

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof HttpError) return void res.status(error.status).json({ error: error.message });
    if (error instanceof ZodError) return void res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
    if (error instanceof SyntaxError) return void res.status(400).json({ error: 'O corpo do pedido não é um JSON válido.' });
    console.error(error);
    res.status(500).json({ error: 'Algo falhou no servidor.' });
  });

  return app;
}
