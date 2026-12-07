# Lab Equipment Borrowing & Tracking System — Backend

Independent Express.js 5 + TypeScript + Prisma 7 + PostgreSQL 18 + Better Auth REST API.

## Architecture

Layered modular architecture: `Routes → Controllers → Services → Repositories → Prisma/PostgreSQL`.

## Folder Structure

```text
backend/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── config/env.ts
│   ├── lib/{auth.ts, prisma.ts}
│   ├── middleware/{auth.ts, error-handler.ts, not-found.ts, request-logger.ts, security-headers.ts}
│   ├── modules/{users, equipment, borrowing, issuing, returns, dashboard}/
│   ├── routes/{health.routes.ts, index.ts}
│   ├── types/{api.ts, db.ts, express.d.ts}
│   ├── utils/api-response.ts
│   ├── validators/validate.ts
│   ├── app.ts
│   └── server.ts
└── tests/
    ├── *.test.mjs          # PostgreSQL integration tests
    └── unit/*.test.mjs     # Isolated unit tests
```

## Setup & Commands (`backend/package.json`)

```bash
cd backend
npm install
cp .env.example .env
```

Configure `DATABASE_URL` (PostgreSQL 18 on port `5433`), `BETTER_AUTH_SECRET`, `PORT=5000`, `FRONTEND_URL=http://localhost:3000`, and `BETTER_AUTH_URL=http://localhost:5000` in `backend/.env`.

- `npm run db:generate` — Generate Prisma Client
- `npm run db:validate` — Validate `prisma/schema.prisma`
- `npm run db:migrate` — Run Prisma migrations
- `npm run dev` — Start development server (`tsx watch src/server.ts`)
- `npm run build` — Compile TypeScript (`tsc`)
- `npm start` — Run compiled production server (`node dist/server.js`)
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run test:unit` — Run isolated unit tests
- `npm run test:integration` — Run PostgreSQL integration tests
- `npm run test:coverage` — Run unit tests with coverage report
- `npm test` — Run both unit and integration tests
