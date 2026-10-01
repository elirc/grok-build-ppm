# PPM backend: interview pack

`astraupskill/` teaches how this project works. This folder turns it into interview material: what a panel will ask about a layered Express service whose defining moment is a mass-assignment bug, and what you can honestly claim about it.

The project is two npm packages: `backend/` (Express 4, TypeScript, Zod, Prisma 5 over PostgreSQL) and `frontend/` (React and Vite). The domain is portfolio management: `Organization` owns `Portfolio`, which owns `Project`, which owns `Task`, with `Comment` and a self-referencing task dependency relation. The layering is routes to controllers to services, and the subject worth an interview is what happens between the request body and the Prisma call.

## The pitch

"I fixed a mass-assignment hole in a task API and, more usefully, I can tell you exactly what my tests do and do not prove. The route ran `createTaskSchema.parse(req.body)` and threw the result away, then passed the raw body on. Create survived that because the service had an explicit column allowlist, but PATCH did not: `updateTask(id, data: any)` sent whatever arrived straight into `prisma.task.update`, so `createdAt` or a relation-shaped key went to the database. Now the service parses with a strict schema and uses the parsed object as the Prisma argument, absent keys stay absent so PATCH is a real partial update, and `P2025` is the only error translated into a 404 instead of every exception being reported as not-found. Fourteen tests pass, eight backend and six frontend. They mock Prisma at the module boundary, so they prove which arguments reach the write; they do not prove anything about a row on disk."

## Target stacks

Node and TypeScript back-end roles. The vocabulary transfers directly to .NET: strict Zod schemas map to FluentValidation or a request DTO that simply does not have the extra property, and the mass-assignment lesson is the same one ASP.NET teaches with bind attributes. Prisma's `P2025` corresponds to `DbUpdateConcurrencyException` on a missing row.

## Two-week plan

- Days 1 to 3: [01-INTERVIEW-QUESTIONS.md](01-INTERVIEW-QUESTIONS.md) with `backend/src/services/taskService.ts` and the `astraupskill/snapshots/` originals side by side.
- Days 4 and 5: [02-STORIES-AND-RESUME.md](02-STORIES-AND-RESUME.md).
- Days 6 to 8: [03-CODE-READING-DRILL.md](03-CODE-READING-DRILL.md).
- Days 9 to 11: [04-TAKE-HOME.md](04-TAKE-HOME.md).
- Days 12 and 13: [05-SYSTEM-DESIGN-FOLLOWUPS.md](05-SYSTEM-DESIGN-FOLLOWUPS.md).
- Daily: [06-FLASHCARDS.md](06-FLASHCARDS.md).

## Limits to say first, because they are large

From `astraupskill/VERIFICATION.md`: no PostgreSQL database was used in verification, so no test proves persistence, a foreign key or a migration. There is no authorization anywhere; the task routes are unauthenticated and there is no membership check, so any caller can read or edit any task. `authService.ts:31` falls back to the literal secret `change-this-in-production` when `JWT_SECRET` is unset. There is no pagination, no organization bootstrap endpoint, and the task and project screens are list scaffolds. This is a small, honest teaching codebase, and an interview answer that treats it as production-ready will not survive the second question. `astraupskill/05-PRACTICE.md` exercise 8 exists specifically to close one of those gaps against a real database.
