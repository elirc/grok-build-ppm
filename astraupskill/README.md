# Active task CRUD course

This course follows the active Grok PPM runtime: a React/Vite frontend calls an Express 4 API, controllers call TypeScript services, services validate with Zod, and Prisma writes PostgreSQL. The bounded repair fixes a dangerous boundary in `backend/src/routes/taskRoutes.ts` and `backend/src/services/taskService.ts`. `backend/src/controllers/taskController.ts` was deliberately **not** changed - it is byte-identical to [snapshots/taskController-before.ts.txt](snapshots/taskController-before.ts.txt), and `diff` will tell you so. It still forwards `req.body` straight into `taskService.updateTask`, and that is now safe only because the service validates. That is the lesson of this course in one sentence: put the trust boundary where every caller must cross it, not in the one caller you happened to be looking at. The original PATCH route discarded its parsed result; the controller then passed raw `req.body` to `updateTask(id, data: any)`, allowing unsupported fields such as `createdAt` or nested relation-shaped keys to reach the Prisma update boundary. Create already had an explicit Prisma field allowlist; its improvement here is strict runtime validation and normalization. The repaired service parses again, preserves omission and explicit null, and classifies only Prisma `P2025` as missing.

## Before you start

**You should already know:** TypeScript basics, what an HTTP request body is, and how to run `npm` scripts. Helpful but not required: any previous exposure to Express or Prisma. This course does **not** require a PostgreSQL server for its main path - the backend tests mock Prisma - so you can complete chapters 1 to 7 with Node alone. Exercise 8 is the exception and says so.

**Tools:** Node 22.x, npm 10.x. Backend and frontend are separate npm packages with separate lockfiles; `npm ci` must be run in each. The commands in [VERIFICATION.md](VERIFICATION.md) are written for PowerShell; on macOS or Linux drop the `$LASTEXITCODE` guards (a non-zero exit already stops a `set -e` shell) and use `cd` instead of `Set-Location`.

**Pacing (about 5 hours, and it is a drill rather than a build):**

| Chapter | Budget |
| --- | --- |
| [01 Codebase map](01-CODEBASE-MAP.md) | 30 min |
| [02 Concepts](02-CONCEPTS.md) | 1 hour - the async-handler and omission-vs-null sections repay a second read |
| [03 Worked change](03-WORKED-CHANGE.md) | 1 hour with the snapshots open beside the current files |
| [04 Testing and debugging](04-TESTING-AND-DEBUGGING.md) | 45 min, including one real `npm test` run |
| [05 Practice](05-PRACTICE.md) exercises 0-4 | one evening |
| [05 Practice](05-PRACTICE.md) exercises 5-8 | a second evening; exercise 8 needs a throwaway database |
| [07 Trace lab](07-TRACE-LAB.md) | 45 min |

## Glossary

- **Mass assignment** - letting caller-supplied keys decide which columns get written. The original PATCH did this by passing `req.body` to `prisma.task.update`.
- **Trust boundary** - the one line of code after which data is known to be valid. In the repair it is the `schema.parse(...)` inside the service, not the route.
- **Parsed value** - what `schema.parse(raw)` *returns*. Calling `parse` and discarding the result validates nothing downstream, because the raw object keeps travelling; that was the bug.
- **`.strict()`** - Zod's setting that makes an unknown key an error instead of silently dropping it. Without it, unknown keys are stripped from the parsed value but remain in `raw`.
- **Omission vs. explicit null** - `{}` means "leave this column alone"; `{ description: null }` means "clear it". A partial-update schema must be able to express both, which is why fields are `.nullable().optional()`.
- **`P2025`** - the Prisma error code for "record to update/delete not found". It is the only failure that may legitimately become a 404.
- **`asyncHandler`** - the wrapper that catches a rejected promise from an `async` route handler and passes it to `next`, because Express 4's router does not await handlers. See [02-CONCEPTS.md](02-CONCEPTS.md).
- **Error middleware** - the four-argument `(err, req, res, next)` Express handler that turns a thrown error into a status code. It only ever runs if something called `next(err)`.
- **Module-boundary mock** - `vi.mock('../lib/prisma')` replaces the Prisma client for the whole test process. It proves what arguments a write *would* receive; it cannot prove persistence, foreign keys or isolation.
- **Ephemeral loopback port** - `app.listen(0, '127.0.0.1')`, which asks the OS for any free port on the local interface. It lets a test drive real routes without colliding with a development server.

Read the chapters in order:

1. [Codebase map](01-CODEBASE-MAP.md) traces React through Express and Prisma.
2. [Concepts](02-CONCEPTS.md) explains parsed values, unknown keys, partial updates, and typed errors.
3. [Worked change](03-WORKED-CHANGE.md) compares exact source snapshots with the repair.
4. [Testing and debugging](04-TESTING-AND-DEBUGGING.md) explains mock and real-route checks.
5. [Practice](05-PRACTICE.md) gives exercises with complete fixtures.
6. [Solutions and review](06-SOLUTIONS-AND-REVIEW.md) supplies matched answers and review prompts.
7. [Trace lab](07-TRACE-LAB.md) records request, validation, Prisma, and HTTP outcomes.
8. [Verification](VERIFICATION.md) records the finite commands and limits.

The setup repair also adds the missing `projectRoutes.ts`, supplies required `organizationId` inputs for registration and portfolio creation, and adds a backend Vitest runner. These are schema-consistency and startup repairs. The original scaffold’s future repository layer, tenant authorization, pagination, and production authentication remain future work; this course does not present them as implemented.

Historical source snapshots are in [astraupskill/snapshots](snapshots). The active backend package has its own generated lockfile, as does the frontend; the root directory is not an npm workspace.
