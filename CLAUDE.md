# O. Pessoal MVDS

Aplicativo pessoal de organização (estilo Notion simplificado) com **Tarefas**, **Metas** e **Hábitos**.

## Stack

- **Frontend:** React 18 + Vite + TypeScript + TailwindCSS
- **Backend:** Node.js + Express + TypeScript + SQLite (better-sqlite3)
- **Sem autenticação** no MVP (usuário único local)

## Estrutura

```
.
├── backend/         # API Express + SQLite
│   ├── src/
│   │   ├── index.ts       # Entry point
│   │   ├── db.ts          # Conexão SQLite + schema
│   │   └── routes/        # tasks, goals, habits
│   └── data/              # SQLite file (gitignored)
└── frontend/        # SPA React
    └── src/
        ├── main.tsx
        ├── App.tsx        # Layout + router
        ├── api.ts         # Cliente HTTP
        ├── components/
        └── pages/         # Tarefas, Metas, Hábitos
```

## Rodando localmente

```bash
# Backend (porta 3001)
cd backend && npm run dev

# Frontend (porta 5173, proxy /api -> 3001)
cd frontend && npm run dev
```

Acesse `http://localhost:5173`.

## Convenções

- UI em **português (PT-BR)**.
- Commits seguem Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`.
- Toda alteração é commitada e empurrada para GitHub (`okisantt/o-pessoal-mvds`) assim que uma unidade de trabalho termina — não acumular commits não-empurrados.
- Identidade de commit: `okisantt <devvreplace@gmail.com>` (configurada globalmente).

## Modelo de dados (SQLite)

- **tasks**: `id`, `title`, `description`, `done`, `due_date`, `priority`, `created_at`
- **goals**: `id`, `title`, `description`, `target_value`, `current_value`, `unit`, `deadline`, `created_at`
- **habits**: `id`, `title`, `description`, `frequency` (`daily`|`weekly`), `created_at`
- **habit_checkins**: `id`, `habit_id`, `date` (ISO YYYY-MM-DD), `created_at`

## API (prefixo `/api`)

| Método | Rota                           | Descrição                            |
|--------|--------------------------------|--------------------------------------|
| GET    | `/api/tasks`                   | Lista tarefas                        |
| POST   | `/api/tasks`                   | Cria tarefa                          |
| PATCH  | `/api/tasks/:id`               | Atualiza tarefa                      |
| DELETE | `/api/tasks/:id`               | Remove tarefa                        |
| GET    | `/api/goals`                   | Lista metas                          |
| POST   | `/api/goals`                   | Cria meta                            |
| PATCH  | `/api/goals/:id`               | Atualiza (inclui progresso)          |
| DELETE | `/api/goals/:id`               | Remove meta                          |
| GET    | `/api/habits`                  | Lista hábitos + histórico de check-ins |
| POST   | `/api/habits`                  | Cria hábito                          |
| DELETE | `/api/habits/:id`              | Remove hábito                        |
| POST   | `/api/habits/:id/checkins`     | Check-in (body: `{ date }`)          |
| DELETE | `/api/habits/:id/checkins/:date` | Remove check-in daquela data      |
