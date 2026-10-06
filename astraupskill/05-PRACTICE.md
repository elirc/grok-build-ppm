# 05. Practice exercises

These exercises use the active backend and are designed to be solved before reading [06-SOLUTIONS-AND-REVIEW.md](06-SOLUTIONS-AND-REVIEW.md).

## Set up a workspace first, or the exercises are pre-answered

Exercises 2 to 6 ask you to write code that already exists in final form in the delivered tree. If you open `backend/src/services/taskService.ts` looking for a starting point, you will find the answer, and the exercise becomes a copy. Work from the "before" state instead:

```powershell
New-Item -ItemType Directory -Force backend\src\practice
Copy-Item astraupskill\snapshots\taskService-before.ts.txt backend\src\practice\taskService.ts
Copy-Item astraupskill\snapshots\taskRoutes-before.ts.txt backend\src\practice\taskRoutes.ts
Add-Content backend\.gitignore "`nsrc/practice/"
```

On macOS or Linux:

```bash
mkdir -p backend/src/practice
cp astraupskill/snapshots/taskService-before.ts.txt backend/src/practice/taskService.ts
cp astraupskill/snapshots/taskRoutes-before.ts.txt  backend/src/practice/taskRoutes.ts
printf '\nsrc/practice/\n' >> backend/.gitignore
```

Edit the copies, not the delivered files. When you think you are done, diff your version against the real one - `diff backend/src/practice/taskService.ts backend/src/services/taskService.ts` - and treat every difference as a question to answer rather than a mistake to correct.

## Exercise 0: watch it fail, before you fix anything (red first, 20 minutes)

The snapshots in [snapshots/](snapshots) are the exact pre-repair files. This exercise puts one of them back so you can see the tests that defend the repair go red.

1. Run the suite as delivered: from `backend/`, `npm test -- --reporter=dot`. It must report **8 passed** before you touch anything.
2. Save a copy of the real service (`Copy-Item src/services/taskService.ts src/services/taskService.ts.keep`), then overwrite it with `astraupskill/snapshots/taskService-before.ts.txt`.
3. Run `npm test -- --reporter=dot` again. Record, by name, every case that fails and the exact assertion message. Predict first: which of the eight defend the *strictness* of the schema, which defend *normalization* (trimming, date coercion), and which defend the *P2025 classification*? Your failure list is the answer key to your own prediction.
4. Note what does **not** fail. The create path had an explicit Prisma allowlist even before the repair, so cases about create may still pass. That is a real and useful observation: the original code was not uniformly unsafe, it was unsafe at one boundary.
5. Restore (`Move-Item -Force src/services/taskService.ts.keep src/services/taskService.ts`), rerun, and confirm 8 passing again before continuing.

Write down one sentence you could not have written before doing this: "the test that would have caught the original mass-assignment bug is ______, and it fails with ______."


## Exercise 1: find the discarded PATCH parse

The regression target is the PATCH service’s raw `any` mass assignment. The create service already maps its supported fields explicitly; its strict schema check is a separate validation improvement. Use an unsupported `createdAt` or nested relation key in the PATCH body when tracing this exercise.

Read the exact [route snapshot](snapshots/taskRoutes-before.ts.txt). Write down the value returned by `createTaskSchema.partial().parse` and the value eventually passed to Prisma. Construct a PATCH body with a valid title, project id, and nested `relation` key. Predict whether Prisma receives that key. Then explain why Zod’s default object behavior is insufficient when the parsed value is discarded.

**Check:** your prediction says Prisma receives the key. Confirm it with Exercise 0: the case `rejects raw PATCH fields and malformed JSON before any write` is in your failure list, because the old service hands the raw object to `prisma.task.update`.

## Exercise 2: define the update contract

Write a strict Zod update schema for `title`, `description`, `status`, `projectId`, `assigneeId`, and `dueDate`. Support `TODO`, `IN_PROGRESS`, `DONE`, and `BLOCKED`. Make nullable fields accept null and omission, but make title and project id non-null strings. Transform dates to `Date` and trim title. Predict the Prisma `data` object for `{ title: '  Fix  ', status: 'DONE' }` and `{ description: null }`.

**Check:** export your schema from `backend/src/practice/updateSchema.ts` and write `backend/src/practice/updateSchema.test.ts` with four assertions. `{ title: '  Fix  ', status: 'DONE' }` parses to exactly `{ title: 'Fix', status: 'DONE' }` (use `toEqual`, so an extra key fails). `{ description: null }` parses to exactly `{ description: null }`. `{ createdAt: '2000-01-01T00:00:00.000Z' }` throws. `{}` throws. `npx vitest run src/practice` from `backend/` reports 4 passed.

## Exercise 3: classify failures

Create a `P2025` error and a normal `Error('database offline')`. Decide which should become null from `updateTask`, which should become false from `deleteTask`, and which should reach the global handler as 500. Explain why a catch-all false result is a correctness bug rather than merely an observability inconvenience.

**Check:** your table has three rows that match the delivered test `maps only Prisma missing records to null/false and propagates outages` (`npx vitest run -t "maps only Prisma"` from `backend/` passes). Your explanation names a client-visible consequence of a false 404: for example, a client that treats 404 as "already deleted" drops its retry and reports success while the row still exists.

## Exercise 4: route and async proof

Start the app on port zero, POST the hostile nested body, PATCH a valid padded title/status body, then make `findMany` reject with a private outage string. Assert 400, 200, and sanitized 500. Close the server in `afterAll`. This is a real route test without a production listener or database.

**Check:** save it as `backend/src/practice/routes.test.ts`. `npx vitest run src/practice` passes. Then break it on purpose: in `backend/src/routes/taskRoutes.ts`, change `asyncHandler(taskController.getTasks)` to plain `taskController.getTasks` and rerun. Your 500 assertion must now fail; Vitest reports an unhandled rejection and the request times out. Restore the line and confirm green. A route test that still passes without the wrapper isn't testing async forwarding.

## Exercise 5: schema-consistent startup

Read the Prisma schema and add the smallest route needed for `/api/projects`. Add `organizationId` to registration and portfolio creation. Do not add tenant authorization or invent a Program model. Run Prisma validation and TypeScript build before adding documentation.

**Check:** with the dummy `DATABASE_URL` from [VERIFICATION.md](VERIFICATION.md), `npx prisma validate` and `npm run build` both exit 0, and `git diff backend/prisma/schema.prisma` is empty (you adapted code to the schema, not the other way round). The last delivered test, `keeps portfolio async errors on the global path and exercises project setup routes`, passes. It sends a project without `portfolioId` and a portfolio without `organizationId`, and expects 400 for both.

Before starting Exercise 6, write the expected boundary for each body. A malformed date should stop at Zod; it should never be explained as a Prisma date error. An unknown relation key should stop before the mutation mock. A P2025 error should travel from service null to controller 404. An outage should travel from service throw through `asyncHandler` and `next` to sanitized 500. A successful padded title should be visible in the exact Prisma argument as a trimmed string. These predictions turn the course into a debugging drill instead of a collection of happy-path assertions.

## Exercise 6: frontend setup

Fix the task and project page imports if they point from `features/*` to the wrong `api` directory. Add Vite ambient types and finite Vitest imports. Run the existing TaskList tests with `--run`, then run the production build. Record which failures were setup failures versus product behavior.

**Check:** from `frontend/`, `npm test -- --run` reports `6 passed` and `npm run build` exits 0. Your notes put at least one failure in each column, or explain why a column is empty.

## Exercise 7: response contracts across the browser boundary

A successful task delete returns HTTP 204 with no body. Predict what happens if a shared client always calls `res.json()`. Registration and login return `{ user, token }` directly, whereas task and portfolio reads return `{ data: ... }`. Write a client test for each shape, then confirm that the required organization identifier reaches registration and portfolio creation. Finally test a 404 string error, a 500 nested message, and a proxy response that is not JSON. Use synthetic fetch responses; this exercise does not require a database or user account.

**Check:** your tests pass against the delivered `frontend/src/api/client.ts`. Then copy `astraupskill/snapshots/client-before.ts.txt` over it and rerun. At least the 204 test must fail, because the old `request` always calls `res.json()`, and so must the auth-payload test, because the old client returns `json.data` for auth too. Restore the delivered file afterwards.

## Exercise 8: prove one claim against a real database, not a mock

Every backend test in this project mocks Prisma at the module boundary. That is enough to prove *which arguments* reach the write, and it is the right tool for the mass-assignment lesson - but it cannot prove that the row on disk is unchanged, because there is no row and no disk. This exercise closes that gap for exactly one claim.

The claim to prove: **a PATCH containing an unsupported field leaves the stored task byte-for-byte unchanged.**

1. Get a disposable PostgreSQL database. Either start one you are willing to throw away (`docker run --rm -e POSTGRES_PASSWORD=dev -p 55432:5432 postgres:18`) or copy the pattern from the separate `elirc/grok-build-order` repository, which creates and destroys its own cluster with no Docker daemon. Its `scripts/test-database.mjs` allocates a loopback port, runs `initdb`, `pg_ctl start`, `createdb`, applies the migration, runs the suite with a replaced `DATABASE_URL`, and stops the cluster in a `finally`. Read it, and the guard at the top of that repo's `backend/src/__tests__/orderService.test.ts`, before writing your own. The parts worth copying are the port allocation and the refusal to reset anything unless a test marker and the exact database name are present.
2. Point `DATABASE_URL` at it and run `npx prisma migrate deploy` (or `prisma db push` for a scratch database).
3. Write **one** integration test that does not mock Prisma: create an organization, project and task through the real client; read the task row and keep it; `fetch` a PATCH to the running app with `{ "title": "Ship it", "createdAt": "2000-01-01T00:00:00.000Z" }`; assert 400; then re-read the row and assert every column is identical to the copy you kept, including `updatedAt`.
4. Assert the count of tasks did not change either. A validator that rejects the body but has already opened a transaction is a different bug from one that rejects before touching the database, and only the row comparison can tell them apart.

Two things you will notice that a mock never shows you: the `updatedAt` column is maintained by Prisma's `@updatedAt`, not by your service, so "unchanged" has to include it; and a foreign key that the mock cheerfully accepted (`projectId: 'does-not-exist'`) now fails with `P2003` rather than passing validation and silently doing nothing. Record both in your notes - they are the two categories of thing mocked suites systematically miss.

State the limit honestly when you are done: you have now proved one claim against a database. The eight delivered backend tests still do not prove persistence, and the course does not pretend otherwise.
