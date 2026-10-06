# Verification and repeatable checks

The final backend suite passed eight tests, and the frontend passed six tests across its task-list and API-client suites: fourteen tests in total. Both TypeScript builds completed successfully, including the frontend Vite production build. Prisma schema validation and client generation also completed successfully. These are actual completed process records, not proposed checks.

## Run from the delivered project

Open a PowerShell terminal in the project root. Backend and frontend are separate npm packages, each with its own lockfile. The following backend commands use a dummy local URL for generation and validation only; neither command connects to PostgreSQL or changes its schema.

```powershell
Set-Location backend
npm ci
if ($LASTEXITCODE -ne 0) { throw 'Backend install failed' }
$priorDatabaseUrl = $env:DATABASE_URL
try {
  $env:DATABASE_URL = 'postgresql://user:pass@127.0.0.1:5432/ppm'
  npx prisma validate
  if ($LASTEXITCODE -ne 0) { throw 'Schema validation failed' }
  npm run prisma:generate
  if ($LASTEXITCODE -ne 0) { throw 'Client generation failed' }
} finally {
  $env:DATABASE_URL = $priorDatabaseUrl
}
npm test -- --reporter=dot
if ($LASTEXITCODE -ne 0) { throw 'Backend tests failed' }
npm run build
if ($LASTEXITCODE -ne 0) { throw 'Backend build failed' }
Set-Location ../frontend
npm ci
if ($LASTEXITCODE -ne 0) { throw 'Frontend install failed' }
npm test -- --run
if ($LASTEXITCODE -ne 0) { throw 'Frontend tests failed' }
npm run build
if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed' }
Set-Location ..
```

The recorded environment used Node 22.16.0, npm 10.9.2, Prisma 5.22, Vitest 1.6.0 (backend) and 1.6.1 (frontend), and Vite 5.4.21. Those versions come from the lockfiles and the `RUN v1.6.0` line in the backend test log. The preserved JSON files contain exact commands, working directories, timestamps, exit codes and environment overrides. Their original paths point to the isolated review workspace; the commands above work from the delivered project. See [backend tests](evidence/backend-test-04.log), [backend build](evidence/backend-build-04.json), [frontend tests](evidence/frontend-test-03.log), [frontend build](evidence/frontend-build-03.json), [Prisma validation](evidence/backend-prisma-validate-03.json), and [client generation](evidence/backend-prisma-generate-01.json).

## What the checks establish

The backend uses the actual Express routes on an ephemeral loopback port, with Prisma mocked at its imported module. It checks strict validation, normalized persistence arguments, omission versus null, missing-record classification, safe outage responses and malformed JSON. Unknown PATCH fields stop before a write. The frontend tests task rendering and fetch response handling, including empty 204 deletes, direct auth payloads, CRUD envelopes and readable errors. Mocks reset between cases and the server closes after the suite.

The snapshots preserve seven exact original files so a learner can compare the original create allowlist with the unsafe original PATCH forwarding. The course does not claim that create originally permitted arbitrary Prisma writes. The review also repaired mismatched client organization inputs and response shapes; these defects required behavioral tests because compilation alone could not expose them.

## Practical limits

No PostgreSQL database, migration, production server, real account, external notification or browser end-to-end flow was used. A mock call cannot prove foreign-key enforcement or persistence durability. Organization identifiers must refer to records you create in a disposable development database before using registration or portfolio creation against it; no organization bootstrap endpoint is implemented. The task/project screens remain list scaffolds. Membership authorization, pagination and production identity remain future exercises. Existing auth failure classification and the demo JWT fallback also remain, so passing this course's checks does not establish production readiness.
