# 02. Concepts: parsed data is the write boundary

Zod parsing has a value and a type. `const parsed = schema.parse(raw)` returns a new trusted value and throws a `ZodError` on invalid input. Calling `parse` only for its side effect leaves the original object in circulation. That was the original PATCH defect: stripped unknown fields were not stripped from `req.body`, and the raw object reached Prisma. A strict schema makes unknown keys an explicit 400 instead of silently accepting a relation write.

Create and update are different contracts. Create requires `title` and `projectId`; update is partial and allows any supported field to be omitted. Omission means “do not include this property in Prisma data,” so the database value remains unchanged. Nullable fields accept explicit null to clear a value. A date is accepted as an ISO string and transformed to a JavaScript `Date`, ensuring the Prisma call receives the exact intended type.

The service parses direct callers too. That protects background jobs or future command-line entry points that bypass HTTP. The controller remains thin because it passes the body to a service whose signature is `unknown`; the service owns the trust boundary. A type assertion such as `data as Prisma.TaskUpdateInput` would only silence TypeScript and would not validate runtime JSON.

## Why a rejected async handler vanishes in Express 4

You will meet `asyncHandler` in [03-WORKED-CHANGE.md](03-WORKED-CHANGE.md), and it will look like ceremony unless you understand what it rescues.

Express 4's router calls your handler and ignores the return value. It has no awareness of promises. An `async function` returns a promise immediately, usually still pending, and the router moves on. If that promise later rejects, nobody is listening: the rejection does not reach the error middleware, the client's request hangs until it times out, and Node prints an unhandled-rejection warning to stderr that is easy to miss in a busy log. A synchronous `throw` is fine, because the router is still on the stack inside its own `try`. An asynchronous throw is not, because the router's stack frame is long gone.

Reproduce it in two lines before reading on:

```ts
app.get('/boom', async () => { throw new Error('outage'); });   // Express 4: request hangs, middleware never runs
app.get('/boom', (_req, _res, next) => { Promise.reject(new Error('outage')).catch(next); }); // handled
```

The wrapper in [taskRoutes.ts](../backend/src/routes/taskRoutes.ts) is the second line, generalized:

```ts
const asyncHandler = (handler: RequestHandler): RequestHandler => (req, res, next) => {
  void Promise.resolve(handler(req, res, next)).catch(next);
};
```

`Promise.resolve(...)` tolerates a handler that is not async at all, and `.catch(next)` is what turns a rejection into the `next(err)` call that Express *does* understand. This is why the course can promise that a Prisma outage becomes a sanitized 500: without the wrapper it would become a hung request instead, which is strictly worse because nothing in your monitoring would record a failure. Express 5 does this natively; Express 4, which this project uses, does not.

Typed error classification matters. Prisma uses `P2025` for a missing record in these update/delete operations. Catching every error and returning null converts a database outage into a false 404. The repaired catch checks the concrete Prisma error class and code, then rethrows everything else. The Express error middleware maps Zod errors to 400 and unknown failures to a generic 500 without exposing private database text.

Run this standalone example to see omission and null:

```ts
const update = { description: null };
const data = update; // no title key: title is preserved
console.log(Object.hasOwn(data, 'title'), data.description === null);
```

The output is `false true`. That small distinction drives the full PATCH behavior.

Strictness and normalization solve different problems. `.strict()` answers “which keys may enter the contract?” A `.trim()` transform answers “what canonical value should the allowed string have?” A date transform answers “what runtime type should persistence receive?” A test should assert each separately: unknown keys produce a Zod error, padded title becomes a trimmed string, and an accepted ISO date is a Date. If a test checks only that a call happened, a raw-body implementation can still pass while writing an unexpected relation or unnormalized text.

The public function accepts `unknown` on purpose. Its exported `CreateTaskInput` and `UpdateTaskInput` describe the input shape, while the schema output types describe transformed values. Keeping those concepts separate avoids telling callers that they may pass a Date when the JSON boundary supplies strings. The service is the place where untrusted input becomes the parsed output consumed by Prisma.
