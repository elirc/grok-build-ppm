# 07. Trace lab

Use the same task id `task-1` and the following request ledger. The Prisma mock is the observation point for persistence arguments; the HTTP response is the boundary observed by a client.

| Scenario | Input | Service/Prisma result | HTTP result | Mutation? |
| --- | --- | --- | --- | --- |
| Hostile create validation | `{title:'Task', projectId:'p', relation:{connect:{id:'x'}}}` | Zod unrecognized key; create mock untouched (create also has an existing allowlist) | 400 validation details | No |
| Hostile PATCH | `{title:'Ready', createdAt:'2000...'}` | Zod unrecognized key; update mock untouched | 400 validation details | No |
| Valid update | `{title:'  Ready  ', status:'DONE'}` | `{title:'Ready',status:'DONE'}` | 200 with data | Yes |
| Omitted patch field | `{description:null}` | data has only description null | 200 | Clears description only |
| Missing update | any valid body | Prisma `P2025` becomes null | 404 controller result | No record |
| Missing delete | id absent | Prisma `P2025` becomes false | 404 controller result | No record |
| Outage GET | no body | normal Error rethrown | 500 generic message | Unknown |
| Wrong kind | `{status:7}` | Zod validation before Prisma | 400 | No |

Walk the valid update line by line. React’s `taskApi` serializes JSON; Express parses it; `asyncHandler` schedules the controller and catches rejection; `updateTask` parses and transforms; Prisma receives the normalized object; the controller wraps the result in `data`. Now walk the hostile body. The strict parser rejects `relation`, so there is no Prisma call to inspect. That absence is the security property under test.

The schema repair ledger has three startup rows. Before the change, `index.ts` imported a missing project route; now the route exists. Before the change, registration’s Prisma data omitted required `organizationId`; now the request requires it and service forwards it. Before the change, portfolio creation omitted the same required relation; now it is explicit. None of these rows claims tenant authorization. They simply make the existing database contract and import graph honest.

Lab prompt: replace the outage with a P2025-shaped object that is not the Prisma error class. Predict the result: it should propagate as 500, because matching a code string alone would be too broad.

The trace also clarifies what is and is not proven. A mocked `task.create` call proves the exact object handed to Prisma, including normalization and absence of hostile keys. It cannot prove PostgreSQL accepted the row or enforced foreign keys. Prisma schema validation proves the schema is internally coherent, but it does not contact a database or run a migration. The frontend build proves TypeScript and Vite wiring, while the TaskList tests prove rendering. None of those checks turns the scaffold’s future tenant authorization into a current feature. Keep each claim attached to the observation that supports it.

## The schemas that make the hostile rows fail

Both hostile rows in the ledger stop at `backend/src/services/taskService.ts:31`. `.strict()` is what turns an unrecognized key into a Zod error, and the update schema's `.refine` is what makes an empty PATCH a validation failure rather than a no-op write.

```ts
export const createTaskSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().nullable().optional(),
  status: taskStatus.optional(),
  projectId: z.string().trim().min(1),
  assigneeId: z.string().trim().min(1).nullable().optional(),
  dueDate,
}).strict();

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1).optional(),
  description: z.string().trim().nullable().optional(),
  status: taskStatus.optional(),
  projectId: z.string().trim().min(1).optional(),
  assigneeId: z.string().trim().min(1).nullable().optional(),
  dueDate,
}).strict().refine((value) => Object.keys(value).length > 0, { message: 'At least one task field is required.' });
```

