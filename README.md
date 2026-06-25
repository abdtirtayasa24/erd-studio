# ERD Studio

ERD Studio is a local-first web app for designing relational database schemas visually and generating SQL DDL for PostgreSQL and MySQL.

## Stack
- Next.js
- TypeScript
- Tailwind CSS
- React Flow
- Zustand
- CodeMirror
- IndexedDB

## Features
- visual table layout on a canvas
- table, column, relationship, and index editing
- SQL preview and copy/download
- PostgreSQL/MySQL SQL generation
- local save/load, import/export
- autosave, undo/redo, keyboard shortcuts

## Development
```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Quality checks
```bash
npm test
npm run test:e2e
npm run build
```

## Deploy
Minimal Node deployment:
```bash
npm ci
npm run build
npm start
```

The app is frontend-only and stores project data locally in the browser.

## Notes for contributors
- Read `AGENTS.md` and `CONTEXT.md` first.
- Keep SQL generation in `src/lib/sql-generator.ts`.
- Keep validation in `src/lib/validation.ts`.
- Update tests when behavior changes.
