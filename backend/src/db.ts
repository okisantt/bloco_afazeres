import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

export type Db = DatabaseSync;

/** Cada item é uma versão do banco. Para mudar, acrescente um item; nunca edite um antigo. */
const MIGRATIONS = [
  `
  CREATE TABLE IF NOT EXISTS tasks (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    description TEXT    DEFAULT '',
    done        INTEGER NOT NULL DEFAULT 0,
    due_date    TEXT,
    priority    TEXT    NOT NULL DEFAULT 'media' CHECK (priority IN ('baixa','media','alta')),
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS goals (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    title         TEXT    NOT NULL,
    description   TEXT    DEFAULT '',
    target_value  REAL    NOT NULL DEFAULT 100,
    current_value REAL    NOT NULL DEFAULT 0,
    unit          TEXT    DEFAULT '',
    deadline      TEXT,
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS habits (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    description TEXT    DEFAULT '',
    frequency   TEXT    NOT NULL DEFAULT 'daily' CHECK (frequency IN ('daily','weekly')),
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS habit_checkins (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    habit_id   INTEGER NOT NULL,
    date       TEXT    NOT NULL,
    created_at TEXT    NOT NULL DEFAULT (datetime('now')),
    UNIQUE (habit_id, date),
    FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
  );
  `,
  // Dia em que a tarefa foi concluída. Sem isto não dá para saber o que foi feito "hoje".
  'ALTER TABLE tasks ADD COLUMN done_on TEXT;',
];

export function openDb(file: string): Db {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');

  const { user_version: current } = db.prepare('PRAGMA user_version').get() as { user_version: number };
  MIGRATIONS.slice(current).forEach((sql, index) => {
    db.exec(`BEGIN; ${sql} PRAGMA user_version = ${current + index + 1}; COMMIT;`);
  });
  return db;
}

export const all = <T>(db: Db, sql: string, ...params: SQLInputValue[]) => db.prepare(sql).all(...params) as T[];
export const one = <T>(db: Db, sql: string, ...params: SQLInputValue[]) => db.prepare(sql).get(...params) as T | undefined;
export const run = (db: Db, sql: string, ...params: SQLInputValue[]) => db.prepare(sql).run(...params);

/** INSERT a partir de um objeto já validado. As colunas vêm do esquema, nunca do pedido. */
export function insert(db: Db, table: string, data: Record<string, SQLInputValue>) {
  const columns = Object.keys(data);
  const { lastInsertRowid } = run(
    db,
    `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
    ...Object.values(data),
  );
  return Number(lastInsertRowid);
}

/** UPDATE só do que veio. Mandar null limpa o campo; não mandar mantém como está. */
export function update(db: Db, table: string, id: number, data: Record<string, SQLInputValue | undefined>) {
  const entries = Object.entries(data).filter((entry): entry is [string, SQLInputValue] => entry[1] !== undefined);
  if (entries.length === 0) return;
  run(
    db,
    `UPDATE ${table} SET ${entries.map(([column]) => `${column} = ?`).join(', ')} WHERE id = ?`,
    ...entries.map(([, value]) => value),
    id,
  );
}
