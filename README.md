# bloco_afazeres

Personal organizer with a Notion-style interface, covering tasks, goals and habits.

## Features

- **Tasks** — create, edit and complete tasks, with priorities and due dates
- **Goals** — set a numeric target, track progress in percent and set a deadline
- **Habits** — daily or weekly habits, check-ins by date and automatic streaks

## Tech

| Layer | Stack |
| --- | --- |
| Frontend | React, Vite, TypeScript, Tailwind CSS |
| Backend | Node.js, Express, TypeScript, SQLite |

## Project structure

```
backend/    REST API (Express) with SQLite persistence
frontend/   Single-page app (React + Vite)
```

## Running locally

Open two terminals at the project root.

**Backend** (port 3001)

```bash
cd backend
npm install
npm run dev
```

**Frontend** (port 5173)

```bash
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173 in your browser.
