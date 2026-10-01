# 01. Codebase map: React to Prisma

The browser entry is `frontend/src/main.tsx`, which mounts the React application. `frontend/src/features/tasks/pages/TasksPage.tsx` uses TanStack Query and calls `taskApi.list` from `frontend/src/api/client.ts`. The client builds URLs from `VITE_API_URL` and returns the `data` property for CRUD envelopes, the direct payload for authentication, and no value for an empty 204. Its task update function sends JSON to `/tasks/:id`; it does not perform domain validation itself.

The backend entry is `backend/src/index.ts`. It loads dotenv, enables CORS and `express.json`, mounts `/api/auth`, `/api/portfolios`, `/api/projects`, and `/api/tasks`, and exposes `/health`. The task router wraps asynchronous handlers with `asyncHandler`, so rejected promises reach the error middleware under Express 4. The router delegates to `taskController`, which delegates to `taskService`.

The service is the write boundary. `createTask` and `updateTask` call strict Zod schemas and use the parsed output. A date string becomes a `Date`; title and optional text fields are trimmed. An omitted update key is absent from Prisma’s `data` object. A JSON null remains null for nullable columns. The service catches a Prisma known request with code `P2025` and translates it to null or false; an outage is rethrown.

Prisma’s schema defines `TaskStatus` values `TODO`, `IN_PROGRESS`, `DONE`, and `BLOCKED`, with nullable `description`, `dueDate`, and `assigneeId`. `projectId` and the required organization relations are scalar foreign keys. The new `projectRoutes.ts` and registration/portfolio inputs make those existing schema requirements explicit.

A route trace exercise: start with `taskApi.update('task-1', { status: 'DONE' })`. Find the fetch call, route path, async wrapper, controller call, service schema parse, Prisma `update`, response envelope, and global error handler. Then repeat with an unknown `relation` key. The repaired trace ends in a 400 before `prisma.task.update` is called.

The app factory seam is deliberately small. `index.ts` exports the configured Express app, while the listener starts only when the compiled module is the main program. Tests can therefore call `app.listen(0, '127.0.0.1', callback)` and use normal `fetch` without binding a public interface or opening a second process. The route still uses the same JSON parser and error middleware as local development. This is stronger than testing a copied handler because it exercises request parsing, route matching, controller response shaping, and asynchronous error forwarding together.
