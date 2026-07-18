# SWE Thought Process Journal - grokbuildppmproject

This document records the thinking process of a skilled software engineer when designing and building this Project Portfolio Management platform.

The goal is to help you (the learner) develop intuition for architecture, trade-offs, and real-world decision making at a mid-to-senior level.

## High-Level Architecture Decisions

### Why Layered Architecture in the Backend?

We chose a classic layered approach:
- Routes → Controllers → Services → Repositories

**Rationale:**
- Separation of concerns makes the code maintainable as complexity grows.
- Services contain business logic and can be tested in isolation.
- Repositories abstract data access, making it easier to swap ORMs or add caching later.
- Controllers stay thin and focused on HTTP concerns (validation, response shaping, auth).

At a mid-level company, you rarely see "everything in one file" or "controllers doing everything." This structure scales to teams.

**Trade-off:** Slightly more files upfront. The benefit appears when you add the 10th feature and don't want to touch 5 different places for a simple change.

### Why TanStack Query + Feature-Based Folders on Frontend?

**TanStack Query (React Query):**
- Server state is fundamentally different from client state.
- It handles caching, background refetching, optimistic updates, loading/error states automatically.
- Using raw useEffect + useState for data fetching leads to bugs (stale data, race conditions, unnecessary re-renders).
- This is the current industry standard in React apps at startups and mid-size companies.

**Feature-based folders** (features/projects, features/tasks, etc.):
- Scales better than "pages/" + "components/" as the app grows.
- Related code stays together.
- Easier to delete or move entire features.
- Encourages thinking in terms of business domains rather than technical layers.

### Why Prisma + PostgreSQL?

- Prisma gives excellent TypeScript support and type safety out of the box.
- PostgreSQL is the default choice for most new backend work at small-mid companies (strong consistency, great tooling, JSON support).
- Migrations are first-class.
- Alternative (Mongo) would have been simpler but teaches weaker relational modeling skills.

We avoided over-engineering with NestJS or full DDD for this project to keep focus on core concepts while still showing proper layering.

### Why Zod Everywhere?

- Single source of truth for data shapes.
- Runtime validation + TypeScript inference.
- Works on both backend and frontend.
- Industry favorite in 2025+ TypeScript stacks.

## Domain Modeling Decisions

A Project Portfolio Management tool has natural hierarchy:
Portfolio → Program (optional) → Project → Task

We kept it to Portfolio / Project / Task for learning focus, but the structure is designed to be extensible.

Key relationships modeled:
- Many-to-many between Users and Projects (via assignments)
- Tasks have dependencies (self-referential)
- Comments belong to tasks
- Activity logs for audit

**Important mid-level lesson:** Model the *domain* first, not just the database tables. The Prisma schema should reflect business concepts.

## Authentication & Authorization Strategy

- JWT for stateless auth (common in API-first apps).
- Role-based access at the organization/portfolio level.
- Middleware for auth, then service-level checks for authorization.
- Never trust the client for permissions.

We intentionally made permissions more realistic than simple "isAdmin" flags. In real companies, access is often contextual (e.g., "can edit this specific project").

## API Design Philosophy

- RESTful with proper resource naming.
- Consistent response shapes: `{ data: ..., meta?: ... }`
- Pagination on *every* list endpoint (never return 10,000 records).
- Filtering and sorting via query params.
- Proper HTTP status codes and error shapes.

This is what separates junior APIs from production ones.

## Frontend State Management Split

- **Server state**: TanStack Query (projects, tasks, comments)
- **UI state**: Local useState / useReducer (modals, form state, filters)
- **Global client state**: Minimal (current user, current portfolio)

Avoid the junior mistake of putting everything in a global store.

## Testing Strategy (Mid/Senior Level)

- Unit tests for services (business logic)
- Integration tests for API routes (with test DB)
- Component + hook tests on frontend
- E2E for critical flows (Playwright recommended)

Tests are not an afterthought. They are part of how we prove the architecture works.

## Common Junior Mistakes This Project Avoids

1. Putting database queries directly in route handlers.
2. Mixing auth logic into React components.
3. Returning raw Prisma objects to the frontend (leaks internal structure).
4. No pagination until the app is slow.
5. Using `any` everywhere instead of proper types.
6. Ignoring error handling and loading states.

## How to Use This Journal

1. Read this *before* diving deep into code.
2. When you see a decision in the source, come back here for the "why".
3. As you extend the project, write your own entries in JOURNAL.md.

The ability to articulate *why* you chose a pattern is what moves you from junior to mid/senior.

---
*This journal is written in the voice of an experienced engineer mentoring someone building this project.*
