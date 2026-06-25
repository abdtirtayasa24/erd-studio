<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This repo uses a newer Next.js build with possible API and convention changes. Before changing framework-level behavior, read the relevant guide under `node_modules/next/dist/docs/` and prefer existing project patterns over memory.
<!-- END:nextjs-agent-rules -->

# ERD Studio Repository Guide

## What this repository is
ERD Studio is a client-side database schema designer built with:
- Next.js App Router
- TypeScript
- Tailwind CSS
- React Flow for the ERD canvas
- Zustand for app state
- CodeMirror for SQL preview
- IndexedDB for local persistence

The product lets users design relational schemas visually, manage tables/columns/relationships, and generate SQL for PostgreSQL and MySQL.

## Current implementation status
Implemented:
- three-panel layout + bottom SQL preview
- table CRUD
- column CRUD
- relationship creation/edit/delete
- SQL generation for tables, foreign keys, indexes, comments, defaults
- local save/load/export/import
- autosave
- undo/redo
- keyboard shortcuts
- unit tests, one store integration test, one Playwright E2E

Still good candidates for future work:
- deeper UI polish/accessibility
- richer drag/drop interactions
- more advanced SQL dialect coverage
- stronger history granularity
- more integration/E2E coverage

## Important files
- `CONTEXT.md` — domain language and UX decisions
- `src/app/page.tsx` — app shell composition
- `src/lib/store.ts` — main Zustand store, history, mutations
- `src/lib/sql-generator.ts` — SQL generation logic
- `src/lib/validation.ts` — validation and warnings
- `src/lib/persistence.ts` — IndexedDB + import/export validation
- `src/components/canvas/*` — React Flow canvas and nodes
- `src/components/sidebar/*` — editing panels
- `src/components/relationships/RelationshipModal.tsx` — relationship creation flow
- `src/components/AutosaveManager.tsx` — autosave and unload warning
- `src/components/KeyboardShortcuts.tsx` — keyboard bindings

## Working rules for future agents
1. Read `CONTEXT.md` before changing behavior.
2. Keep changes small and local; this repo is intentionally MVP-simple.
3. Do not add a backend unless explicitly requested — persistence is local-first.
4. Keep SQL generation isolated in `src/lib/sql-generator.ts`.
5. Keep validation isolated in `src/lib/validation.ts`.
6. If you add a new user-visible behavior, update `CONTEXT.md` and relevant tests.
7. Prefer extending the existing Zustand store over introducing a second state system.
8. Avoid large framework refactors unless the task explicitly asks for them.

## Commands
- `npm run dev` — local development
- `npm test` — unit + integration tests (Vitest)
- `npm run test:e2e` — Playwright E2E
- `npm run build` — production build check

## Testing expectations
For non-trivial logic changes:
- add/update a Vitest test under `src/lib/*.test.ts` or `src/lib/*.integration.test.ts`
- run `npm test`
- run `npm run build`
- run `npm run test:e2e` when UI flow changes materially

## Deployment shape
This is a standard Next.js app. Typical deployment:
1. `npm ci`
2. `npm run build`
3. `npm start`

It also fits Vercel without extra backend services.
