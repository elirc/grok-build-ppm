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
- JWT + role-based permissions

**Frontend**
- React + TypeScript (Vite)
- TanStack Query (server state management)
- React Hook Form + Zod (forms)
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

## Folder Structure

```
grokbuildppmproject/
├── backend/                 # Node + TS + Express + Prisma
│   ├── src/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── types/
│   │   └── ...
│   └── prisma/
├── frontend/                # React + TS + Vite
│   └── src/
│       ├── features/        # Feature-based (portfolios, projects, tasks, etc.)
│       ├── components/
│       ├── hooks/
│       ├── api/
│       └── lib/
├── docker-compose.yml
├── JOURNAL.md               # Senior SWE decision journal
├── PHASE_PLANS.md           # Detailed phases and learning roadmap
└── README.md
```

## Next Steps

See PHASE_PLANS.md for how to extend this project through multiple phases to reach mid/senior level skills.

## Active CRUD Boundary Course

The current task slice is documented in [astraupskill/README.md](astraupskill/README.md). It follows a real task PATCH from React through Express, Zod, Prisma, and error middleware. The course demonstrates why parsed Zod output must be the value sent to Prisma, how omitted fields differ from explicit `null`, and how only Prisma’s missing-record error should become 404. It also records the small schema-consistency repairs for organization identifiers, project routes, and local test startup. The scaffold’s future authentication, tenant authorization, pagination, and repository layers remain documented aspirations rather than implemented behavior.

Good luck – read the comments!
