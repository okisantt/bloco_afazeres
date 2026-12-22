import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { openDb } from './db.js';

const file = process.env.DATABASE_FILE ?? fileURLToPath(new URL('../data/app.db', import.meta.url));
const site = fileURLToPath(new URL('../../frontend/dist', import.meta.url));
const port = Number(process.env.PORT ?? 3001);

// 127.0.0.1: outros aparelhos da rede não enxergam o servidor.
createApp(openDb(file), site).listen(port, '127.0.0.1', () => {
  console.log(`Bloco de Afazeres em http://localhost:${port}`);
});
