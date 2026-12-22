import { mkdtempSync } from 'node:fs';
import { request } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { openDb } from '../src/db.js';

let server: Server;
let base: string;

beforeEach(async () => {
  server = createApp(openDb(':memory:')).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});
afterEach(() => new Promise((resolve) => server.close(resolve)));

async function call(method: string, path: string, body?: unknown) {
  const response = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

describe('tarefas', () => {
  it('cria com valores padrão e ordena por prazo', async () => {
    await call('POST', '/tasks', { title: '  Sem prazo ' });
    await call('POST', '/tasks', { title: 'Depois', due_date: '2026-12-30' });
    await call('POST', '/tasks', { title: 'Antes', due_date: '2026-12-22', priority: 'alta' });
    const { body } = await call('GET', '/tasks');
    expect(body.map((task: { title: string }) => task.title)).toEqual(['Antes', 'Depois', 'Sem prazo']);
    expect(body[2]).toMatchObject({ priority: 'media', done: false, done_on: null });
  });

  it('guarda o dia da conclusão e limpa ao reabrir', async () => {
    const { body: task } = await call('POST', '/tasks', { title: 'Estudar' });
    expect((await call('PATCH', `/tasks/${task.id}`, { done_on: '2026-12-21' })).body).toMatchObject({ done: true, done_on: '2026-12-21' });
    expect((await call('PATCH', `/tasks/${task.id}`, { done_on: null })).body).toMatchObject({ done: false, done_on: null });
  });

  it('null limpa o prazo; campo ausente fica como está', async () => {
    const { body: task } = await call('POST', '/tasks', { title: 'Pagar conta', due_date: '2026-12-22' });
    expect((await call('PATCH', `/tasks/${task.id}`, { title: 'Pagar luz' })).body.due_date).toBe('2026-12-22');
    expect((await call('PATCH', `/tasks/${task.id}`, { due_date: null })).body.due_date).toBeNull();
  });

  it('explica o que está errado em vez de devolver erro 500', async () => {
    expect(await call('POST', '/tasks', {})).toEqual({ status: 400, body: { error: 'Informe o título.' } });
    expect((await call('POST', '/tasks', { title: 'x', priority: 'urgente' })).status).toBe(400);
    expect((await call('POST', '/tasks', { title: 'x', due_date: '2026-02-30' })).body.error).toBe('Esta data não existe.');
    expect((await call('PATCH', '/tasks/999', { title: 'x' })).status).toBe(404);
    expect((await call('DELETE', '/tasks/abc')).status).toBe(404);
  });
});

describe('metas', () => {
  it('aceita progresso e recusa números inválidos', async () => {
    const { body: goal } = await call('POST', '/goals', { title: 'Ler 12 livros', target_value: 12, unit: 'livros' });
    expect((await call('PATCH', `/goals/${goal.id}`, { current_value: 7 })).body.current_value).toBe(7);
    expect((await call('PATCH', `/goals/${goal.id}`, { current_value: -1 })).status).toBe(400);
    expect((await call('PATCH', `/goals/${goal.id}`, { target_value: 'muito' })).status).toBe(400);
  });
});

describe('hábitos', () => {
  it('marcar duas vezes o mesmo dia não duplica nem falha', async () => {
    const { body: habit } = await call('POST', '/habits', { title: 'Ler' });
    await call('PUT', `/habits/${habit.id}/checkins/2026-12-21`);
    const again = await call('PUT', `/habits/${habit.id}/checkins/2026-12-21`);
    expect(again).toMatchObject({ status: 200, body: { checkins: ['2026-12-21'] } });
    expect((await call('DELETE', `/habits/${habit.id}/checkins/2026-12-21`)).body.checkins).toEqual([]);
  });

  it('excluir o hábito leva junto os registros', async () => {
    const { body: habit } = await call('POST', '/habits', { title: 'Correr', frequency: 'weekly' });
    await call('PUT', `/habits/${habit.id}/checkins/2026-12-21`);
    expect((await call('DELETE', `/habits/${habit.id}`)).status).toBe(204);
    expect((await call('GET', '/habits')).body).toEqual([]);
  });
});

describe('proteção', () => {
  const rawGet = (host: string) =>
    new Promise<number>((resolve, reject) => {
      const { port } = server.address() as AddressInfo;
      request({ host: '127.0.0.1', port, path: '/api/tasks', headers: { host } }, (response) => { response.resume(); resolve(response.statusCode ?? 0); }).on('error', reject).end();
    });

  it('só responde quando o endereço é deste computador', async () => {
    expect(await rawGet('localhost:3001')).toBe(200);
    expect(await rawGet('site-malicioso.com')).toBe(403);
  });

  it('não libera leitura para outros sites', async () => {
    const response = await fetch(`${base}/tasks`, { headers: { Origin: 'https://outro.com' } });
    expect(response.headers.get('access-control-allow-origin')).toBeNull();
  });
});

it('atualiza um banco da versão 0.1 sem perder tarefas', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'bloco-')), 'app.db');
  const old = new DatabaseSync(file);
  old.exec(`CREATE TABLE tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, description TEXT DEFAULT '', done INTEGER NOT NULL DEFAULT 0,
    due_date TEXT, priority TEXT NOT NULL DEFAULT 'media', created_at TEXT NOT NULL DEFAULT (datetime('now')));
    INSERT INTO tasks (title) VALUES ('Tarefa antiga');`);
  old.close();
  expect(openDb(file).prepare('SELECT title, done_on FROM tasks').get()).toMatchObject({ title: 'Tarefa antiga', done_on: null });
});
