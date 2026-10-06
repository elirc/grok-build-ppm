# 06. Solutions and review

Work these from the copies in `backend/src/practice/` described at the top of [05-PRACTICE.md](05-PRACTICE.md). If you read this chapter with the delivered `taskService.ts` open, you are reading the same code twice and learning it once.

Exercise 0 solution: with `snapshots/taskService-before.ts.txt` in place, the cases that go red are the ones asserting the *exact* Prisma argument and the ones asserting that no write happened at all - an unsupported key such as `createdAt` now reaches `prisma.task.update`, so `expect(prisma.task.update).not.toHaveBeenCalled()` fails, and the padded-title case fails because nothing trims. The missing-record cases fail differently and more quietly: the original `catch { return null }` turns *any* error into a 404, so a case that injects an outage and expects a 500 gets a 404 instead. Cases about create tend to survive, because the original create service already mapped its fields explicitly - the original code had one unsafe boundary, not four. The sentence you should be able to write afterwards names a specific case and a specific message, not "some tests failed".

Exercise 1 solution: the snapshot parses but discards the result, so the raw body remains the value passed to the controller and service. A strict schema plus use of the returned object is required. The repaired service also parses direct callers because HTTP validation alone cannot protect a future job or CLI.

Exercise 2 solution:

```ts
const updateTaskSchema = z.object({
  title: z.string().trim().min(1).optional(),
  description: z.string().trim().nullable().optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'DONE', 'BLOCKED']).optional(),
  projectId: z.string().trim().min(1).optional(),
  assigneeId: z.string().trim().min(1).nullable().optional(),
  dueDate: z.string().datetime({ offset: true })
    .transform((value) => new Date(value)).nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, { message: 'At least one task field is required.' });
```

`{ title: '  Fix  ', status: 'DONE' }` becomes `{ title: 'Fix', status: 'DONE' }`; `{ description: null }` remains exactly that one clear. No omitted key is synthesized.

Exercise 3 solution: a concrete classifier is:

```ts
function isMissingRecord(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025';
}
```

Only that condition becomes null/false. The outage is rethrown and the error middleware returns `{ error: { message: 'Internal Server Error' } }` with 500. The private message is logged for operators but not sent to the client.

Exercise 4 solution is the test in `backend/src/__tests__/taskService.test.ts`: it creates an ephemeral server from exported `app`, mocks Prisma, sends fetch requests, and closes the server. Exercise 5 uses `projectService` plus `projectRoutes`, and passes `organizationId` through existing schema-required create data. Exercise 6 uses `../../../api/client`, `vite/client` ambient types, and imported Vitest `test`/`expect`.

Reviewer questions: Is every write field represented in the schema? Can unknown nested keys reach Prisma? Does a valid status survive? Does null clear while omission preserves? Does P2025 map to 404 only after the service returns null? Does an outage reach 500 without its database message? Do tests prove a route call and exact persistence arguments? Do docs distinguish mocks from PostgreSQL and scaffold aspirations from current behavior?

## Matched runnable fixture

The following is a complete Vitest fixture (save as `backend/src/__tests__/patch-boundary.test.ts`) for the hostile PATCH case. It shows the imports, a hoisted mock seam, body, and two assertions that matter:

```ts
import { describe, expect, it, vi } from 'vitest';
import { updateTask } from '../services/taskService';
const { prisma } = vi.hoisted(() => ({ prisma: { task: { update: vi.fn() } } }));
vi.mock('../lib/prisma', () => ({ prisma }));

describe('PATCH boundary', () => {
  it('rejects an unsupported mass-assignment field before Prisma', async () => {
    await expect(updateTask('t1', { title: 'Ship', createdAt: '2000-01-01T00:00:00.000Z' }))
      .rejects.toMatchObject({ issues: [{ code: 'unrecognized_keys' }] });
    expect(prisma.task.update).not.toHaveBeenCalled();
  });
});
```

For the valid pair, set `prisma.task.update.mockResolvedValue({ id: 't1' })`, call `updateTask('t1', { title: '  Ship  ', status: 'DONE', dueDate: '2026-09-20T15:30:00.000Z' })`, and assert `toHaveBeenCalledWith` contains `title: 'Ship'`, `status: 'DONE'`, and a Date object. The invalid and valid cases are matched: one proves no mutation, the other proves the exact normalized mutation. Create gets a related strict test, but its service’s explicit allowlist already prevented an extra key from reaching Prisma in the original snapshot.

## Debugging matrix

An invalid date such as `tomorrow` fails the date schema before Prisma. A numeric status such as `7` fails the enum before Prisma. A blank title fails after trimming, so whitespace cannot become a valid title. A null `projectId` fails because the relation is required. A null description, assignee, or due date succeeds and clears that nullable field. An omitted description does not appear in update data and therefore preserves the stored value.

For HTTP, a missing update or delete is 404 only when the mocked Prisma error is the actual `PrismaClientKnownRequestError` with `code: 'P2025'`. An outage from `findMany`, `update`, or `delete` is passed to `next` and becomes 500. The response contains no private host or database message. The test’s `app.listen(0, '127.0.0.1', callback)` binds only the loopback interface and the `afterAll` callback awaits `close`, so no real production listener survives the suite.

The organization and project setup solution is similarly concrete. Registration input includes `organizationId`, then `authService.register` forwards it in `prisma.user.create({ data })`. Portfolio input includes the same field and forwards it to `prisma.portfolio.create`. Project routes use existing `portfolioId`, name, and description columns. These changes satisfy the current schema; they do not prove a caller belongs to that organization. A reviewer should keep that limit in the acceptance report.

When reviewing a patch, read the request twice: once as a client who expects a clear 400, 404, or 500, and once as the database boundary that must receive only canonical fields. The first reading catches confusing API behavior; the second catches raw-object leaks that status assertions miss. Then compare the exact snapshot to the new source, run the finite command, and inspect its raw log. This sequence keeps the lesson evidence based and makes future extensions safer to discuss.

## Exercise 7 solution: match the response before parsing

The repaired `frontend/src/api/client.ts` checks unsuccessful responses first, extracts either a string error or its nested message, and falls back to the status when the body is not JSON. A successful 204 resolves to `undefined` before any body parsing. Ordinary CRUD calls unwrap `json.data`; authentication calls opt into the direct response. Register and portfolio create input types both require `organizationId`, matching the changed backend contract. The active `frontend/src/__tests__/client.test.ts` contains four runnable tests and resets the fetch stub after each test.

For a minimal standalone test within that file, this is the complete assertion body:

```ts
it('accepts empty deletion', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
  await expect(taskApi.delete('task-1')).resolves.toBeUndefined();
});
```

Reuse the file's imports and `afterEach(() => { vi.unstubAllGlobals(); })`. If the implementation resumes unconditional JSON parsing, this assertion fails even though the simulated server reports success. That is a useful regression: it protects the observable client contract rather than mirroring the client's implementation. These fetch mocks prove local handling; they do not prove a browser can create accounts or persist a task against PostgreSQL.

## Exercise 8 review: what a real database adds

There is no single correct implementation here, so review it by what the test proves rather than by its shape. A good answer:

- keeps the whole row, not one field: `const before = await prisma.task.findUniqueOrThrow({ where: { id } })`, then after the rejected PATCH `expect(await prisma.task.findUniqueOrThrow({ where: { id } })).toEqual(before)`. Comparing only `title` would pass even if the service had written `updatedAt`, or had written and rolled back sloppily.
- asserts the row **count** as well, because "unchanged row" and "no extra row" are different claims.
- uses a database it is willing to destroy, and says so in a comment. A test that truncates tables must refuse to run unless the connection string is the disposable one - in the separate `elirc/grok-build-order` repository, `backend/src/__tests__/orderService.test.ts` refuses to run unless `ORDER_TEST_DATABASE` is `owned-temporary-cluster`, the host is `127.0.0.1` and the database is `astra_order_test`, and it re-checks the database name before resetting anything, and copying that guard is the point of reading it.
- tears the database down in a `finally`, so a failed assertion does not leave a cluster or container running.

A weak answer mocks something "just for setup", at which point it is proving the mock again. Another weak answer asserts only the 400 - that is already covered by the existing suite, and the whole value of this exercise is the state comparison that follows the 400.

Two findings you should be able to report: `updatedAt` is written by Prisma's `@updatedAt`, so "nothing changed" includes a column your service never names; and a non-existent `projectId` that the module mock accepted without complaint now fails with `P2003` (foreign key), which is a different error class from `P2025` and must not be mapped to 404. If your classifier treated every `PrismaClientKnownRequestError` as missing, this is where it breaks.
