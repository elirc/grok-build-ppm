# Interview questions: PPM backend

Tags are **[junior]** and **[mid]**. Every line number was checked on disk. Where a claim cannot be proved by this project's tests, the answer says so, because that is the honest answer here.

## Screening

**S1. What does the data model look like? [junior]**
`backend/prisma/schema.prisma`. `Organization` at line 24 owns `User` (line 34, `email @unique`) and `Portfolio` (line 54). `Portfolio` owns `Project` (line 66), which owns `Task` (line 79). `Task` has `title`, optional `description`, a `TaskStatus` defaulting to TODO, an optional `dueDate`, a required `projectId`, an optional `assigneeId`, and a self-referencing many-to-many `dependsOn`/`dependents` pair at lines 94-95. `TaskStatus` is TODO, IN_PROGRESS, DONE, BLOCKED (lines 100-105).

**S2. Trace `PATCH /api/tasks/:id`. [junior]**
`backend/src/routes/taskRoutes.ts:24` wraps `taskController.updateTask` in a local `asyncHandler` (lines 10-12) that catches a rejected promise and calls `next`. The controller (`backend/src/controllers/taskController.ts:41-49`) passes `req.params.id` and `req.body` to the service and turns a `null` result into 404. `backend/src/services/taskService.ts:89-100` parses the body with `updateTaskSchema` and calls `prisma.task.update`. Anything thrown reaches the global handler at `backend/src/index.ts:90-100`.

**S3. Where is the validation boundary, and why there? [mid]**
In the service, at `taskService.ts:76` for create and `:90` for update, not in the route. The reason is the one the worked change makes: a direct service caller, a background job or a test gets the same validation as an HTTP caller. The route's job is only to wrap the handler; the controller's job is to shape the response.

**S4. What does `.strict()` do here? [junior]**
Both task schemas end in `.strict()` (`taskService.ts:38` and `:47`), so an unknown key is a `ZodError` rather than being silently dropped. That matters because the parsed object is passed straight to Prisma as the update argument at line 94; without `.strict()` the schema would be a filter, and a filter that silently drops is harder to debug than one that refuses.

**S5. How are errors turned into responses? [mid]**
`backend/src/index.ts:90-100`. If headers are already sent it delegates. A `SyntaxError` with `type === 'entity.parse.failed'` becomes 400 "Invalid JSON body". A `ZodError` becomes 400 with `details: err.errors`. Everything else is logged server-side and answered as 500 `{ error: { message: 'Internal Server Error' } }`, so an internal message never reaches the client.

**S6. Why does `index.ts` export the app? [mid]**
`backend/src/index.ts:45` exports `app`, and line 105 guards `app.listen` with `require.main === module`. That is what lets a test import the app and bind an ephemeral port without starting a production listener as a side effect of the import. The test that depends on it is "uses parsed bodies on real routes and forwards async outage as sanitized 500" (`backend/src/__tests__/taskService.test.ts:91`).

**S7. How does authentication work? [mid]**
Barely, and this is worth volunteering. `backend/src/routes/authRoutes.ts` has register and login; `backend/src/services/authService.ts:60-76` hashes with bcrypt at cost 10 and signs a JWT containing `userId` and `email` for seven days. Nothing verifies that token on any other route: there is no auth middleware, and the task routes are open. `authService.ts:31` also falls back to the literal string `change-this-in-production` when `JWT_SECRET` is unset.

**S8. What does the response envelope look like? [junior]**
`{ data: ... }` for successful reads and writes (`taskController.ts:23`, `:33`, `:38`, `:48`), 201 on create, 204 with an empty body on delete (line 58), and `{ error: ... }` on failure. The frontend client depends on both shapes, which is what "unwraps CRUD data and preserves portfolio organization input" and "accepts a successful empty DELETE response" (`frontend/src/__tests__/client.test.ts:24` and `:7`) cover.

## Deep dive

**D1. Describe the bug the worked change fixed. [mid]**
Two related ones. The route called `createTaskSchema.parse(req.body)` and discarded the result, then handed the controller the original body (`astraupskill/snapshots/taskRoutes-before.ts.txt:28` and `:41`). Create survived because the old service still built an explicit allowlist for the Prisma `data`. Update did not: `updateTask(id: string, data: any)` passed the raw body into `prisma.task.update` (`astraupskill/snapshots/taskService-before.ts.txt:65-70`), so `createdAt`, `updatedAt` or a relation-shaped key reached the database. The fix moved the parse into the service and used the parsed object as the argument (`backend/src/services/taskService.ts:90-95`).

**D2. Why is "parse and discard" so easy to miss in review? [mid]**
Because it looks like validation and behaves like validation for every malformed body. A reviewer sees `parse(req.body)` on the line above the call and stops reading. It only fails for an input that is valid-shaped but has extra keys, and only when the downstream code forwards the raw object. The lesson the course draws is the one to say out loud: a validator is only effective if its return value is the thing you use.

**D3. Why does PATCH leave absent keys absent? [mid]**
Because `updateTaskSchema` (`taskService.ts:40-47`) marks every field optional and does not default anything, so `{ status: 'DONE' }` produces exactly `{ status: 'DONE' }` and Prisma updates one column. Filling omitted keys with `null` would turn a partial update into a destructive full replacement. Create is the opposite by design: `createTask` at lines 78-85 spells out `description ?? null`, `assigneeId ?? null`, `dueDate ?? null`, because the create contract chose to make absence explicit. Two different contracts, both deliberate.

**D4. `updateTaskSchema` has a `.refine`. What for? [junior]**
`taskService.ts:47` rejects an empty object with "At least one task field is required." Without it, `PATCH` with `{}` would parse, reach Prisma with no data, and return 200 having done nothing, which is a response that lies about having made a change.

**D5. What is `P2025` and why is it special? [mid]**
It is Prisma's "record to update or delete does not exist". `isMissingRecord` at `taskService.ts:112-114` checks for exactly that code, and only that case maps to `null` from `updateTask` or `false` from `deleteTask`, which the controller turns into 404. The old code caught every exception and returned not-found (`astraupskill/snapshots/taskService-before.ts.txt:71-74` and `:81-83`), so a database outage was reported to the user as "Task not found" and nothing was logged. "maps only Prisma missing records to null/false and propagates outages" (`backend/src/__tests__/taskService.test.ts:80`) is the regression.

**D6. Why is reporting an outage as 404 worse than reporting it as 500? [mid]**
Because 404 is actionable in the wrong direction. The client stops retrying, the user believes their task was deleted by someone else, and no server log line exists to contradict either of them. A 500 is ugly but true, and the handler at `index.ts:98` logs it while returning only a generic message. The interview point is that error classification is part of the contract, not an afterthought.

**D7. Explain the `asyncHandler` in the task router. [mid]**
`taskRoutes.ts:10-12` wraps a handler and does `void Promise.resolve(handler(req, res, next)).catch(next)`. Express 4 does not await handlers, so a rejected promise from an async handler is an unhandled rejection and the global error handler never runs. On Node 15 and later that is fatal by default (`--unhandled-rejections=throw`): one failed database call takes the whole process down. On older Node the request just hangs until the client times out. The wrapper converts the rejection into `next(error)`. The test that proves it end to end is "uses parsed bodies on real routes and forwards async outage as sanitized 500" (`taskService.test.ts:91`), and `astraupskill/02-CONCEPTS.md` has the section on this failure mode.

**D8. The auth routes do not use that wrapper. Is that a bug? [mid]**
Not a crash or a hang, because they wrap their own bodies in `try/catch` (`backend/src/routes/authRoutes.ts:41-68` and `:71-88`). It is an inconsistency: two error-handling conventions in one codebase, and the auth one swallows everything, so a database outage during login is answered as 401 "Invalid email or password" at line 86. That is the same classification defect the task service just fixed, still present one file away. Saying that in an interview is better than defending it.

**D9. How much do the backend tests actually prove? [mid]**
They prove which arguments reach Prisma. `backend/src/__tests__/taskService.test.ts` mocks Prisma at the module boundary and runs the real Express routes on an ephemeral loopback port, so it can assert that a rejected PATCH performs no write at all ("rejects raw PATCH fields and malformed JSON before any write", line 35) and that create normalizes its inputs (line 65). They cannot prove persistence, foreign keys, or that a row on disk is unchanged, because there is no row and no disk. `astraupskill/VERIFICATION.md` states it, and exercise 8 of `astraupskill/05-PRACTICE.md` closes the gap for exactly one claim.

**D10. What would the real database catch that the mock does not? [mid]**
Two categories the practice text names explicitly. `updatedAt` is maintained by Prisma's `@updatedAt` (`schema.prisma:88`), not by the service, so "the row is unchanged" has to include a column no test currently thinks about. And a `projectId` pointing at nothing is accepted happily by a mock but fails against PostgreSQL with `P2003`, because `Task.project` is a required relation (`schema.prisma:90`). Neither is a code defect; both are proof defects.

**D11. Where is the authorization? [mid]**
There is none. No route checks a token, an organization or a project membership. `getAllTasks` at `taskService.ts:54-63` returns every task in the database with the assignee joined, ordered by `createdAt desc`, with no filter and no pagination. `astraupskill/VERIFICATION.md` lists membership authorization and pagination as future exercises. In a review I would rank that above the mass-assignment bug that was fixed, and I would say so.

**D12. The task dependency relation is self-referencing many-to-many. What does that cost? [mid]**
`dependsOn` and `dependents` at `schema.prisma:94-95` give Prisma an implicit join table, which is convenient and means there is no place to put an attribute on the edge, such as a dependency type or who created it. It also has no cycle protection: nothing prevents A depending on B depending on A, and no code reads the relation today. It is schema that is ahead of the behaviour, which is fine as long as it is stated.

**D13. `createTask` spells out each column instead of spreading the parsed object. Why? [mid]**
Defence in depth and an explicit contract. `taskService.ts:78-85` names the six columns it writes, so even if the schema later gained a field, the create path would not start writing it by accident. It is also where `?? null` turns absence into an explicit null, which the update path deliberately does not do. The cost is that adding a field means editing two places, which is the trade being made.

**D14. `frontend/src/api/client.ts` had defects too. What kind? [mid]**
Shape mismatches rather than logic bugs: client organization inputs and response shapes that did not match the server, which compilation could not catch because the boundary is `fetch` and JSON. `astraupskill/VERIFICATION.md` says these required behavioural tests, and the four cases in `frontend/src/__tests__/client.test.ts` are the result, covering the empty 204 delete, the direct auth payload, the `{ data }` envelope and both server error shapes plus a non-JSON outage.

## Behavioral

**B1. Tell me about a security bug you found. [mid]**
*Situation:* the task API looked validated. The route parsed the body with a Zod schema, then called the controller with the original request body. *Task:* work out whether the hole was real, and how far it reached. *Action:* I traced the body through to the Prisma call and found `updateTask(id, data: any)` forwarding it verbatim, so a PATCH could set `createdAt` or supply relation-shaped keys; create escaped only because the old service happened to keep an explicit allowlist. I moved the parse into the service, made both schemas `.strict()`, and used the parsed object as the write argument. *Result:* "rejects raw PATCH fields and malformed JSON before any write" and "rejects unknown and nested write fields before create mutation" (`backend/src/__tests__/taskService.test.ts:35` and `:47`) fail if anyone reintroduces it, and the original files are kept in `astraupskill/snapshots/` so the diff is reviewable.

**B2. Tell me about a time you were careful about what your tests proved. [mid]**
This project. Every backend test mocks Prisma at the module boundary, which is the right tool for the mass-assignment lesson because it can assert that no write was attempted at all. It is the wrong tool for persistence. Rather than let fourteen green tests imply more than they do, the verification document says no PostgreSQL database was used and the practice chapter sets one exercise that proves a single claim, a rejected PATCH leaving the stored row byte-for-byte unchanged, against a real database including `updatedAt`. Knowing which claim a test can support is more useful than the count.

**B3. Describe a small change with a large effect. [mid]**
Exporting the app and guarding `listen` with `require.main === module` (`backend/src/index.ts:45` and `:105`). Before that, importing the module to test a route would have started a listener. Afterwards, the suite can bind an ephemeral port, drive the real router and the real error handler, and close cleanly, which is how the async-rejection behaviour is proved rather than argued.

**B4. What would you fix first if this were yours? [mid]**
Not the thing I fixed. Authorization: there is no auth middleware, so `GET /api/tasks` returns every task in the database to anyone who asks. The mass-assignment bug is the more interesting story, but the missing access control is the larger hole, and after it comes the JWT fallback secret at `backend/src/services/authService.ts:31` and the login catch-all at `backend/src/routes/authRoutes.ts:86` that turns any failure into 401.

**B5. How do you communicate an unfinished system? [mid]**
By writing the limits down where they are hardest to miss and by keeping the original files. `astraupskill/VERIFICATION.md` lists what was not exercised, `astraupskill/snapshots/` holds seven pre-change files so nobody has to trust a description of the old behaviour, and the course explicitly does not claim that create ever permitted arbitrary Prisma writes, even though that would have made the story sound better.

## Follow-ups the interviewer asks next

**F1. You moved validation into the service. Does the controller now do anything?**
It maps a `null` or `false` return into 404 and chooses the status codes, which is the part that belongs to HTTP. That thinness is why it was left unchanged by the fix, which `astraupskill/README.md` calls out deliberately: the defect was in the layer that talked to Prisma, so that is the layer that changed. A candidate who moves validation into the controller has recreated the original bug for any non-HTTP caller.

**F2. `dueDate` is `z.string().datetime({ offset: true })`. Why the offset requirement?**
`taskService.ts:29` requires an explicit offset and then transforms to a `Date`. Accepting a naive timestamp would mean the server guessing a timezone, and the guess would differ between a developer laptop and a server. Requiring the offset pushes that decision to the client, which is the only party that knows what the user meant. The nullable-and-optional combination is what makes `{ dueDate: null }` a clear and an omitted `dueDate` a no-op.

**F3. `getAllTasks` includes the assignee and has no limit. What happens at 100000 tasks?**
One query returning every row with a join, serialized to JSON in one response. It will not error; it will take seconds and use a lot of memory, and the front end will render all of it. Pagination is listed as a future exercise in `astraupskill/VERIFICATION.md`. The fix is a bounded `take` with a cursor on `(createdAt, id)`, and it has to come with the authorization filter, because paging over rows the caller should not see is still a leak.

**F4. Registration requires an `organizationId`. Where does the first one come from?**
Nowhere in the API. `authRoutes.ts:31` requires it and `User.organizationId` is a non-null relation (`schema.prisma:44`), but there is no organization bootstrap endpoint, so the first organization must be created directly in the database. `astraupskill/VERIFICATION.md` says exactly that. It is an honest gap rather than a bug, and it is the first thing a real deployment would need.

**F5. Would you keep the `try/catch` in the auth routes or move to the async wrapper?**
Move, and the argument is uniformity. Two conventions in one service mean a reviewer has to check which one a new route follows, and the auth version currently converts every failure into a client error, so an outage is reported as bad credentials. The wrapper plus the global handler at `backend/src/index.ts:90-100` already distinguishes Zod from unknown, and login would only need its one deliberate case, invalid credentials, kept as an explicit 401.

**F6. If you had four hours, what would you do?**
An auth middleware that verifies the token and attaches the user, a project-membership check composed into the task queries, and a bounded list. Then exercise 8 from `astraupskill/05-PRACTICE.md`, because the moment there is a real database in the test path, the foreign keys and `updatedAt` start being proved instead of assumed.
