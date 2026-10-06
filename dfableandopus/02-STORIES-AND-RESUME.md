# Stories, resume lines and the spoken summary

## STAR story 1: the validator whose result was thrown away

**Situation.** The task API looked validated. `POST` and `PATCH` both called a Zod schema on the request body and then called the controller. The parsed result was never used: the route ran `createTaskSchema.parse(req.body)` and then `await taskController.createTask(req, res)` with the original request (`astraupskill/snapshots/taskRoutes-before.ts.txt:28-29`, and the same pattern for PATCH at `:41-42`).

**Task.** Decide whether this was cosmetic or a real hole, and fix it where every caller crosses the boundary rather than in the one route I was looking at.

**Action.** Tracing the body downstream showed create was accidentally safe, because the old service still built an explicit Prisma allowlist, while update was not: `updateTask(id: string, data: any)` forwarded the raw object into `prisma.task.update` (`astraupskill/snapshots/taskService-before.ts.txt:65-70`), so `createdAt` or a relation-shaped key reached the database. I moved the parse into the service and used its output as the Prisma argument (`backend/src/services/taskService.ts:89-95`), made both schemas `.strict()` (lines 38 and 47), and left `backend/src/controllers/taskController.ts` untouched on purpose: it still forwards `req.body`, and that is now safe because the trust boundary sits below it.

**Result.** Two named cases fail if anyone reintroduces it: "rejects raw PATCH fields and malformed JSON before any write" and "rejects unknown and nested write fields before create mutation" (`backend/src/__tests__/taskService.test.ts:35` and `:47`). The controller being byte-identical to its snapshot is checkable with `diff`, which is the evidence that the fix went in the right layer.

## STAR story 2: a database outage that reported itself as "not found"

**Situation.** Both write paths caught every exception and reported a missing record. `updateTask` returned `null` from a bare `catch` (`astraupskill/snapshots/taskService-before.ts.txt:71-74`) and `deleteTask` returned `false` from `catch {}` (lines 81-83). The controller turns both into 404.

**Task.** Make the response tell the truth about which failure happened.

**Action.** `isMissingRecord` at `backend/src/services/taskService.ts:112-114` narrows to `Prisma.PrismaClientKnownRequestError` with code `P2025`, and only that case returns `null` or `false`; anything else is rethrown and reaches the global handler at `backend/src/index.ts:90-100`, which logs it server-side and returns a generic 500 with no internal detail.

**Result.** "maps only Prisma missing records to null/false and propagates outages" (`taskService.test.ts:80`) pins the distinction, and "uses parsed bodies on real routes and forwards async outage as sanitized 500" (line 91) proves it end to end through the real router. The user-visible difference is the important one: a 404 tells someone their task was deleted, a 500 tells them to try again, and only one of those is true during an outage.

## STAR story 3: making the routes testable without starting a server

**Situation.** Proving the async behaviour needed the real Express app, but importing the entry point started a listener, so a suite could not import it safely.

**Task.** Make the app importable without a side effect, and prove that a rejected async handler becomes a 500 response rather than a crashed process or a hung request.

**Action.** `backend/src/index.ts:45` exports `app` and line 105 guards `app.listen` with `require.main === module`. The task router wraps every handler in `asyncHandler` (`backend/src/routes/taskRoutes.ts:10-12`), which does `void Promise.resolve(handler(...)).catch(next)`; without it, Express 4 leaves a rejected promise as an unhandled rejection, which on Node 15 and later exits the process by default (older Node leaves the request hanging until the client gives up).

**Result.** The suite binds an ephemeral loopback port, drives the real routes and the real error handler, and closes afterwards. Fourteen checks pass overall, eight backend and six frontend, with both TypeScript builds and the Vite production build green, recorded in `astraupskill/VERIFICATION.md` with the command logs in `astraupskill/evidence/`.

## Resume bullets

- Closed a mass-assignment hole in an Express and Prisma task API where the route parsed the request body and discarded the result, relocating validation into the service so that non-HTTP callers cross the same boundary.
- Replaced catch-all error handling that reported every failure as 404 with narrow classification of Prisma `P2025`, so that database outages surface as logged, sanitized 500s instead of misleading not-found responses.
- Defined distinct create and update contracts with strict Zod schemas: create makes absent nullable values explicit, update leaves omitted keys absent so PATCH is a true partial update and an empty body is rejected.
- Made the Express app importable by guarding `listen` with `require.main === module`, enabling route-level tests on an ephemeral port that exercise the real router, async wrapper and global error handler.
- Documented precisely what fourteen passing tests do and do not establish, and specified a follow-up exercise that proves one persistence claim against a real PostgreSQL database rather than a module mock.

## 60-second spoken summary

"It is a portfolio, project and task API: Express and TypeScript with Prisma over PostgreSQL, layered as routes, controllers, services, and a small React front end. The interesting part is a bug that is easy to miss in review. The route called a Zod schema on the body and then passed the original body to the controller, so the validation looked real but the parsed object was thrown away. Create happened to survive because the service listed its columns explicitly; update did not, because it took `data: any` and handed it straight to Prisma, so a PATCH could carry `createdAt` or relation-shaped keys into the write. I moved the parse into the service, made both schemas strict, and kept the update schema partial so an omitted field stays omitted. The second half was error classification: the old code returned not-found for every exception, so an outage looked like a deleted task. Now only Prisma's `P2025` becomes a 404. The thing I would want to say in an interview is what the tests prove: they mock Prisma, so they prove which arguments reach the write, and nothing about a row on disk."

## What I would do next

Two things, in this order. First, authorization, because it is the biggest hole and it is not the one I fixed: no route verifies the JWT that `backend/src/services/authService.ts` issues, so `GET /api/tasks` returns every task in the database (`backend/src/services/taskService.ts:54-63`) with no filter and no limit. `astraupskill/VERIFICATION.md` lists membership authorization and pagination as future exercises, and the two have to be done together, since paging over rows the caller should not see is still a leak. I would also remove the fallback secret at `authService.ts:31`, which silently signs tokens with `change-this-in-production` when the environment variable is unset.

Second, exercise 8 of `astraupskill/05-PRACTICE.md`: prove one claim against a real database. Every backend test mocks Prisma at the module boundary, which is right for the mass-assignment lesson and useless for persistence. The exercise proves that a rejected PATCH leaves the stored row byte-for-byte unchanged, including the `@updatedAt` column that no service code touches, and it surfaces the other category a mock cannot see, a `projectId` that does not exist failing with `P2003` instead of passing validation and quietly doing nothing.
