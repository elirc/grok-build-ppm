# grokbuildppmproject

**Project Portfolio Management Platform** (Educational Fullstack App)

This is a medium-large CRUD project designed to help upskill from junior to mid/senior SWE level.

## Why This Project?

Building a realistic PPM tool forces you to deal with:
- Complex domain modeling (hierarchies: Portfolio → Program → Project → Task)
- Relationships and constraints (dependencies, assignments, permissions)
- Advanced API design (pagination, filtering, search, sorting, bulk operations)
- Proper architecture (layered backend, feature-based frontend)
- Testing strategy (unit, integration, E2E)
- Real-world concerns: RBAC, audit logs, activity feeds, scalability patterns

It mirrors what engineers build at small-to-mid size companies for internal tools or SaaS products.

## Tech Stack (Modern JS Startup Style)

**Backend**
- Node.js + TypeScript
- Express (lightweight, common in startups)
- Prisma + PostgreSQL (type-safe ORM, industry standard)
- Zod (validation)
- JWT issued on register/login (no route verifies it yet; roles exist only in the schema)

**Frontend**
- React + TypeScript (Vite)
- TanStack Query (server state management)
- Tailwind CSS
- React Router
- Feature-based architecture

**Other**
- Docker Compose for Postgres
- Heavy comments for learning

## Project Goals (Upskilling Focus)

- Learn **clean architecture** and separation of concerns
- Master **API design** beyond basic CRUD
- Build **testable** code with real testing examples
- Understand **trade-offs** in frontend state management
- Practice **domain modeling** with real business rules
- See how a senior engineer thinks (see JOURNAL.md and PHASE_PLANS.md)

## Quick Start (For Learning)

1. Read `JOURNAL.md` first – this explains the thought process of a skilled SWE.
2. Read `PHASE_PLANS.md` to understand the roadmap.
3. Explore the code – every important file has detailed comments explaining *why* things are done a certain way.
4. Run the projects (backend + frontend) once you have Docker and Node.

This project is intentionally **not** production-complete. The value is in the learning and comments.

## Folder Structure (as committed, checked 2026-10-06)

```
grokbuildppmproject/
├── backend/                 # Node + TS + Express 4 + Prisma 5
│   ├── prisma/schema.prisma # Organization, User, Portfolio, Project, Task, Comment (no migrations yet)
│   └── src/
│       ├── index.ts         # app setup, routes, global error handler; exports `app`
│       ├── lib/prisma.ts    # Prisma client singleton
│       ├── routes/          # auth, portfolio, project, task routers
│       ├── controllers/     # taskController only
│       ├── services/        # auth, portfolio, project, task (Zod schemas live in taskService)
│       └── __tests__/       # taskService.test.ts (8 Vitest tests, Prisma mocked)
├── frontend/                # React 18 + TS + Vite + TanStack Query + Tailwind
│   └── src/
│       ├── api/client.ts    # fetch wrapper + authApi/portfolioApi/projectApi/taskApi
│       ├── features/        # portfolios, projects, tasks (list pages; TaskList component)
│       ├── hooks/           # usePortfolios
│       └── __tests__/       # client.test.ts (4) + TaskList.test.tsx (2)
├── astraupskill/            # The CRUD-boundary course (start here)
├── dfableandopus/           # Interview prep built on the course
├── docker-compose.yml       # Postgres 16 on 5432
├── JOURNAL.md               # Senior SWE decision journal
├── PHASE_PLANS.md           # Detailed phases and learning roadmap
└── README.md
```

There is no `repositories/`, `middleware/` or `types/` layer yet: controllers and services call Prisma directly. Auth middleware, the repository layer and React Hook Form forms are Phase 1–2 work in PHASE_PLANS.md.

## Next Steps

See PHASE_PLANS.md for how to extend this project through multiple phases to reach mid/senior level skills.

## Active CRUD Boundary Course

The current task slice is documented in [astraupskill/README.md](astraupskill/README.md). It follows a real task PATCH from React through Express, Zod, Prisma, and error middleware. The course demonstrates why parsed Zod output must be the value sent to Prisma, how omitted fields differ from explicit `null`, and how only Prisma’s missing-record error should become 404. It also records the small schema-consistency repairs for organization identifiers, project routes, and local test startup. The scaffold’s future authentication, tenant authorization, pagination, and repository layers remain documented aspirations rather than implemented behavior.

Good luck – read the comments!
