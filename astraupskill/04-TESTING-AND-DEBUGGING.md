# 04. Testing and debugging

The backend test file now uses Vitest mocks for the actual Prisma client module and starts the exported Express app on an ephemeral port. Its eight tests cover the service boundary and real HTTP routes; the groups below explain the main cases. First, a hostile unknown nested key is passed directly to `createTask`; the test expects a Zod unrecognized-key issue and verifies `prisma.task.create` was never called. This proves validation sits before mutation.

Second, a valid create uses a padded title, status, nullable fields, and an ISO date. The exact Prisma argument must contain `Ship report`, `IN_PROGRESS`, nulls, and `new Date(...)`. Third, a partial update checks that only supplied keys appear in `data`, then checks explicit null clears for description, due date, and assignee. This catches accidental use of a full object or default values.

Fourth, service failures distinguish `P2025` from synthetic outage errors for both update and delete. Fifth, real HTTP calls send an unknown create field and a padded valid PATCH, then make GET fail with a private outage message. The route returns 400 for the hostile body, 200 for the valid body, and sanitized 500 for the outage. Async forwarding is therefore exercised rather than inferred.

When debugging, inspect the mutation mock call first. A call on an invalid body means the controller or service forwarded untrusted data. If the call is correct but the response is 404 during an outage, inspect the catch classifier. If tests pass while `npm run build` fails, inspect test globals, Vite ambient types, and relative frontend imports; those setup defects were repaired as part of this bounded project.

A minimal route assertion looks like this:

```ts
const response = await fetch(`${baseUrl}/api/tasks`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ title: 'Task', projectId: 'p', relation: { connect: { id: 'x' } } })
});
expect(response.status).toBe(400);
```

The test does not claim PostgreSQL persistence because Prisma is mocked.

Read the failing body as a diagnostic signal. `{ dueDate: 'tomorrow' }` is a schema failure and should produce a 400 with issue details. `{ status: 'PAUSED' }` is also a schema failure because the enum is intentionally limited to the four schema values. `{ projectId: null }` fails the required relation rule. `{ description: null }` succeeds because that column is nullable. `{}` fails the chosen empty PATCH contract before Prisma, so an outage test must use a valid non-empty body such as `{ title: 'Present' }` to reach the mocked database. This distinction keeps test intent explicit.

The final review added a direct hostile PATCH and a real PATCH route body with a nested relation, asserting no update call. It also sends malformed JSON through Express and expects 400 with a safe message before any create call. Mock implementations reset before every test, so an earlier simulated outage cannot leak into a later case.

The frontend has two existing TaskList rendering tests and four client contract tests. The latter use real `Response` objects with mocked fetch: an empty 204, direct auth payloads, a CRUD data envelope, required organization inputs, and error responses with different shapes. A build alone would not detect an unconditional JSON parse on DELETE, because that code is well typed while still failing at runtime. Read the verification chapter for the actual terminal results rather than treating this test description as evidence of a pass.
