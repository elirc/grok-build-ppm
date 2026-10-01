# 03. Worked change: strict schemas and classified errors

The exact pre-change files are preserved in [taskRoutes-before.ts.txt](snapshots/taskRoutes-before.ts.txt), [taskService-before.ts.txt](snapshots/taskService-before.ts.txt), and [taskController-before.ts.txt](snapshots/taskController-before.ts.txt). The route used `createTaskSchema.parse(req.body)` but discarded the result, then called the controller with the original body. The original create service still constructed an explicit Prisma allowlist, so an extra create key did not reach that write. The real mass-assignment defect was `updateTask(id, data: any)`: raw PATCH data, including unsupported fields such as `createdAt` or relation-shaped keys, was sent into Prisma. The update and delete catches returned not-found for every exception.

The repaired service establishes a single concrete sequence:

```ts
export async function updateTask(id: string, input: unknown) {
  const data = updateTaskSchema.parse(input);
  try {
    return await prisma.task.update({ where: { id }, data });
  } catch (error) {
    if (isMissingRecord(error)) return null;
    throw error;
  }
}
```

`updateTaskSchema` is strict, supports all four Prisma task statuses, and leaves absent keys absent. Its date transform creates a `Date`; its string transforms trim titles and optional text. The create path makes nullable absent values explicit as `null` because that is the chosen create contract. Direct service callers therefore receive the same validation as HTTP callers.

The task router now uses a typed asynchronous wrapper for GET, POST, PATCH, and DELETE. The global error handler recognizes `ZodError` and returns 400 details. It logs an unexpected error server-side but returns only `Internal Server Error` to the client. `index.ts` exports the Express app and guards `listen` with `require.main === module`, making a real route test possible without starting a production listener on import.

The setup repairs are intentionally small. `projectRoutes.ts` supports list/create against existing Project fields. Portfolio creation and registration require `organizationId`, matching the schema’s non-null relation. No authorization or tenant membership check is invented.

Here is a complete before-and-after request pair for the central defect. In the old path, the route might appear to validate this body, but its return value was thrown away:

```ts
const raw = { title: '  Ship  ', status: 'DONE', createdAt: '2000-01-01T00:00:00.000Z' };
createTaskSchema.partial().parse(raw); // validation result is discarded by the old route
await taskService.updateTask('task-1', raw as any); // raw createdAt remains available
```

The repaired PATCH path has one trusted value and no assertion escape hatch:

```ts
const data = updateTaskSchema.parse({ title: '  Ship  ', status: 'DONE' });
await prisma.task.update({ where: { id: 'task-1' }, data });
```

The example is a source-grounded teaching reduction; the production service performs the parse itself and the route calls the controller. Its observable difference is the Prisma argument: the title is trimmed, only known status is retained, and `createdAt` cannot exist in the strict parsed object. Create receives the same strict validation, then its existing allowlist chooses the supported create columns. For PATCH, the service does not fill omitted keys. A body `{ status: 'DONE' }` sends only status, while `{ dueDate: null }` sends only the clear. This is why a schema transform belongs before the Prisma call rather than beside it.

For error boundaries, compare two concrete outcomes. A mocked `new Prisma.PrismaClientKnownRequestError('missing', { code: 'P2025', clientVersion: '5.22.0' })` makes `updateTask` return null and the controller emits 404. A normal `Error('database offline')` is rethrown, the async wrapper calls `next`, and middleware emits a generic 500. No branch guesses from an error message or hides an outage as “not found.”

The browser-side repair completes the response path: `taskApi.delete` handles the controller's empty 204, authentication keeps the direct user/token payload, and string or nested error messages remain readable. Required organization identifiers now appear in the frontend input types as well as backend schemas. Malformed JSON is rejected by Express parsing and mapped to 400 before route execution. These details matter because correct persistence validation can still leave the application confusing to use if its client misreads a successful response.
