# Phase Plans - grokbuildppmproject

This document provides a structured roadmap for building and extending this Project Portfolio Management platform.

The phases are designed to progressively build mid-to-senior level skills in architecture, APIs, React patterns, testing, and domain modeling.

## Current State (Foundation)

**What has been scaffolded:**
- Basic folder structure (backend + frontend)
- Prisma schema with Portfolio, Project, Task, User, Comment models
- Layered backend (routes → controllers → services → repositories)
- Express + TypeScript setup
- React + Vite + TypeScript frontend skeleton with TanStack Query
- Heavy comments throughout for learning

**Next:** Implement core CRUD + authentication in Phase 1.

> **Status 2026-10-06 (checked against the code):**
> - The scaffold list above overstates the layering. There is no `repositories/` folder, and only tasks have a controller; portfolio and project routes call their services directly.
> - **Phase 1, partly done.** `POST /api/auth/register` and `/login` hash with bcrypt and issue a JWT, but no middleware verifies it, so every route is open. Portfolios and projects have list + create only. Tasks have full CRUD with strict Zod validation (the `astraupskill/` course). There's no pagination, no authorization, and no React Hook Form; the frontend pages are read-only lists with no auth screens. The schema's roles are `OWNER`/`ADMIN`/`MEMBER`, not the four roles named below.
> - **Phase 2, schema only.** `Task.status`, `assigneeId`, the `dependsOn`/`dependents` self-relation and the `Comment` model exist in `schema.prisma`, but no endpoint or UI uses them. (`Comment.authorId` has no relation to `User`.)
> - **Phase 3, started.** A global error handler maps malformed JSON and `ZodError` to 400 and everything else to a generic 500, and `/health` exists. Tests: 8 backend (Prisma mocked, real routes) + 6 frontend.
> - **Phases 4–5:** only `docker-compose.yml` (Postgres 16). No migrations directory exists yet.

---

## Phase 1: Core Domain + Authentication + Basic CRUD

### Goals
- Users can sign up / log in (JWT)
- Create and manage Portfolios
- Create and manage Projects inside Portfolios
- Create and manage Tasks inside Projects
- Basic role-based access (Owner, Admin, Contributor, Viewer)

### Backend Work
1. Set up authentication:
   - User model + password hashing
   - Login/register endpoints
   - JWT middleware
2. Implement full CRUD for:
   - Portfolios
   - Projects (scoped to portfolio)
   - Tasks (scoped to project)
3. Add basic authorization checks in services/middleware
4. Add pagination + simple filtering on list endpoints
5. Add Zod validation on all inputs

### Frontend Work
1. Auth flow (login/register pages, protected routes)
2. Portfolio list + creation
3. Project list + creation (nested under portfolio)
4. Task list + creation (nested under project)
5. Basic task detail view
6. Use TanStack Query for all data fetching
7. Simple forms with React Hook Form + Zod

### Testing Focus
- Backend: Unit tests for services (e.g., "can user create task in this portfolio?")
- Backend: Integration tests for key routes using supertest
- Frontend: Component tests for TaskList and ProjectList

**Learning Objectives:**
- Understand layered architecture in practice
- Learn proper auth patterns
- Practice API design with pagination
- See how frontend state management interacts with APIs

---

## Phase 2: Advanced Features & Domain Complexity

### Goals
Add the features that make this feel like a real PPM tool.

### Key Features
- Task status / board view (Todo, In Progress, Done)
- Task assignment to users
- Task dependencies (simple predecessor/successor)
- Comments on tasks
- Activity feed (who did what and when)
- Basic search + advanced filters (status, assignee, due date)
- Role-based UI (hide actions based on permissions)

### Backend Work
1. Expand Task model (status, assignee, dependencies)
2. Add Comment model + endpoints
3. Add ActivityLog model (audit trail)
4. Implement filtering, search, and sorting in services
5. Add permission checks at service layer (not just middleware)
6. Consider using database transactions where needed

### Frontend Work
1. Kanban board UI for tasks (can use simple drag-and-drop or libraries)
2. Task assignment dropdown
3. Comments section on task detail
4. Activity log view
5. Advanced filter sidebar + URL-synced filters
6. Optimistic updates for status changes using TanStack Query

### Architecture Notes
- Move more logic into services (e.g., "can this user transition this task?")
- Start thinking about domain events (task moved → create activity log)
- Keep repositories focused on data access only

**Learning Objectives:**
- Complex domain modeling
- Real authorization logic (beyond simple roles)
- Advanced React patterns (optimistic UI, compound components)
- API design for filtering and search

---

## Phase 3: API Quality, Testing & Observability

### Goals
Make the system production-grade in terms of reliability and maintainability.

### Key Work
- Full pagination implementation (cursor or offset with metadata)
- Consistent error handling middleware + error shapes
- Request validation everywhere
- Logging (structured logs with correlation IDs)
- OpenAPI / Swagger documentation for the API
- Rate limiting on sensitive endpoints

### Testing Strategy (Expand Significantly)
**Backend:**
- Unit tests for all services (aim for high coverage on business logic)
- Integration tests for routes (use a test database)
- Contract tests or snapshot tests for API responses

**Frontend:**
- Component tests for all major UI pieces
- Hook tests for custom data hooks
- E2E tests with Playwright for critical flows (create project → add task → change status)

**Integration:**
- Test that permissions are actually enforced end-to-end

### Architecture Improvements
- Add proper error classes
- Introduce a response formatter utility
- Consider extracting a shared "domain" package (monorepo style) in the future
- Add health check and readiness endpoints

**Learning Objectives:**
- Professional API design
- Building a real testing culture
- Observability basics
- Making code resilient

---

## Phase 4: Advanced Architecture & Performance

### Goals
Push toward senior-level thinking around scalability and maintainability.

### Possible Features / Refactors
- Soft deletes + audit logs for everything
- Advanced search (full-text or using a search service)
- Caching layer (Redis) for frequently accessed portfolios/projects
- Background jobs (e.g., sending notifications when task is assigned)
- File attachments on tasks
- Basic reporting (e.g., "tasks by status per portfolio")

### Architecture Evolution
- Evaluate moving toward a more explicit Clean Architecture or modular monolith
- Introduce domain events for decoupling (task completed → update portfolio progress)
- Add API versioning strategy
- Better separation of public API vs internal concerns

### Performance & Scalability Thinking
- Database indexing strategy
- N+1 query prevention (already helped by Prisma includes)
- Frontend performance (virtualized lists for large task boards)
- Query optimization for reports

**Learning Objectives:**
- Thinking about scale before you need it
- Trade-offs between simplicity and future-proofing
- Observability and debugging production issues

---

## Phase 5: Production Readiness & Polish

### Goals
Make the project look and feel like something that could actually ship.

### Work Items
- Proper environment configuration and secrets management
- Docker setup for easy local development (already started)
- CI/CD pipeline examples (GitHub Actions)
- Comprehensive README with architecture diagrams
- End-to-end testing for happy paths
- Accessibility and basic UX polish
- Error boundaries and graceful degradation on frontend
- Rate limiting, input sanitization, and security headers

---

## Suggested Learning Order

1. **Phase 1 first** — Get auth + basic CRUD working end-to-end.
2. **Add testing early** (don't wait until Phase 3).
3. Tackle one major feature from Phase 2 at a time.
4. After each phase, update your personal notes in JOURNAL.md.

## How to Use These Plans

- Treat this as a living document.
- Update PHASE_PLANS.md with your own learnings and deviations.
- When stuck, refer back to JOURNAL.md for the "why" behind decisions.
- Challenge yourself: After implementing a feature, ask "How would I do this differently at 10x scale?"

---

**Remember:** The real value is not having a finished app. The value is the decisions you make and the understanding you develop while building it.

Good luck building this one!
