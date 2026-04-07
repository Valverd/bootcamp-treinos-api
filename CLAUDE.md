# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- **Start development server**: `npm run dev` (uses tsx with watch mode)
- **Lint**: `npx eslint .`
- **Format**: `npx prettier --write .`
- **Generate Prisma client**: `npx prisma generate`
- **Run database migrations**: `npx prisma migrate dev`
- **Start database**: `docker-compose up -d`

## Architecture Overview

This is a **Fastify-based REST API** for workout plan management with the following architecture:

### Tech Stack
- **Runtime**: Node.js 24.x with ESM (`"type": "module"`)
- **Framework**: Fastify 5.x with Zod type provider for runtime type safety
- **Database**: PostgreSQL 16 with Prisma 7.x ORM
- **Auth**: Better Auth with email/password, Prisma adapter, and OpenAPI plugin
- **Documentation**: Scalar API reference (`/docs`) combining app and auth schemas

### Project Structure

```
src/
├── index.ts                 # Fastify server setup, swagger, CORS, routes
├── lib/
│   ├── auth.ts             # Better Auth configuration with Prisma adapter
│   └── db.ts               # Prisma client with pg adapter (singleton)
├── routes/
│   └── workout-plan.ts     # Route handlers using Zod schemas
├── usecases/
│   └── CreateWorkoutPlan.ts # Business logic with Prisma transactions
├── schemas/
│   └── index.ts            # Zod schemas (shared between routes and validation)
├── errors/
│   └── index.ts            # Custom error classes (NotFoundError)
└── generated/prisma/         # Auto-generated Prisma client (do not edit)
```

### Key Patterns

1. **Route Registration**: Routes are registered in `src/index.ts` with prefixes (e.g., `/workout-plans`)

2. **Type Safety**: Uses `fastify-type-provider-zod` for end-to-end type safety:
   - Zod schemas define request/response shapes in `src/schemas/`
   - Routes use `fastify.withTypeProvider<ZodTypeProvider>()`

3. **Database Transactions**: Complex operations use `prisma.$transaction()` for atomicity (see `CreateWorkoutPlan.ts`)

4. **Auth Integration**: Better Auth mounts at `/api/auth/*` with a custom handler that converts Fastify requests to Fetch API format

5. **Session Validation**: Routes extract sessions via `auth.api.getSession({ headers: fromNodeHeaders(request.headers) })`

### Database Schema

- **User**: Core user model with relations to WorkoutPlan, Session, Account
- **WorkoutPlan**: Plan header with nested WorkoutDay[] and WorkoutExercise[]
- **WorkoutDay**: Individual days with weekDay enum (MONDAY-SUNDAY) and isRest flag
- **WorkoutExercise**: Exercise details (sets, reps, restTimeInSeconds, order)
- **WorkoutSession**: Tracks user workout sessions (startedAt, completedAt)
- **Session/Account/Verification**: Better Auth tables

### Environment Variables

Required in `.env`:
- `PORT`: Server port (default: 8080)
- `DATABASE_URL`: PostgreSQL connection string
- `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`: For docker-compose
- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`: Auth configuration

### Generated Code

The Prisma client is generated to `src/generated/prisma/` (configured in `prisma/schema.prisma`). Import from there, not `@prisma/client`:
- `import { PrismaClient } from "./generated/prisma/client.js"`
- `import { WeekDay } from "./generated/prisma/enums.js"`

TypeScript uses `"moduleResolution": "nodenext"` - all imports need `.js` extensions even for `.ts` files.

## Git Workflow

### Conventional Commits

Sempre usar **Conventional Commits** para mensagens de commit. Formato:

```
<type>(<scope>): <description>

[body]

[footer]
```

**Tipos comuns:**
- `feat`: Nova funcionalidade
- `fix`: Correção de bug
- `chore`: Tarefas de manutenção (build, deps, config)
- `docs`: Documentação
- `refactor`: Refatoração de código
- `test`: Testes
- `style`: Formatação (espaços, ponto-e-vírgula, etc.)

**Exemplos:**
- `feat: add endpoint to start workout session`
- `fix(workout-plan): validate active plan before starting session`
- `chore: add coverImageUrl to workout day schema`
- `docs: update API examples in CLAUDE.md`