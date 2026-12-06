# Lab Equipment Borrowing & Tracking System

University Web Database Programming (WDB) 5-day group project for managing laboratory equipment inventory, borrowing requests, approvals, issuing, and returns.

---

## Project Objectives

- Provide a centralized catalog of laboratory equipment with real-time availability tracking.
- Enable students/borrowers to submit borrowing requests and track request status.
- Enable lab staff/admins to approve, reject, issue, and record equipment returns.
- Maintain a reliable PostgreSQL database audit trail of borrowing and return history.

---

## Architecture

This repository contains **one GitHub repository** with **two completely independent applications**:

- **`frontend/`**: Next.js (App Router) + React + TypeScript + Tailwind CSS + shadcn/ui + Better Auth React Client.
- **`backend/`**: Node.js + Express.js + TypeScript + PostgreSQL + Prisma ORM + Better Auth Server.

Each application has its own `package.json`, `package-lock.json`, `node_modules/`, build pipeline, and GitHub Actions CI workflow. There are **no** npm workspaces or root-level `package.json`.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, `lucide-react`, Better Auth React Client |
| **Backend** | Node.js, Express.js, TypeScript, REST API |
| **Database** | PostgreSQL, Prisma ORM (`@prisma/adapter-pg`) |
| **Authentication** | Better Auth (centralized in `backend/`, consumed via `better-auth/react` in `frontend/`) |
| **CI/CD** | GitHub Actions (`frontend-ci.yml`, `backend-ci.yml`) |

---

## Folder Structure

```text
lab-equipment-borrowing-system/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/
│   │   │   ├── (dashboard)/
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── layout/
│   │   │   └── shared/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── services/
│   │   ├── types/
│   │   └── styles/
│   ├── .env.example
│   ├── next.config.ts
│   ├── package.json
│   ├── package-lock.json
│   └── tsconfig.json
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/
│   │   ├── lib/
│   │   ├── middleware/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── equipment/
│   │   │   ├── borrowing/
│   │   │   ├── issuing/
│   │   │   └── returns/
│   │   ├── routes/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── .env.example
│   ├── eslint.config.mjs
│   ├── package.json
│   ├── package-lock.json
│   ├── prisma.config.ts
│   └── tsconfig.json
├── docs/
│   ├── SRS/
│   ├── diagrams/
│   ├── screenshots/
│   ├── API-DOCUMENTATION.md
│   └── DEVELOPMENT-GUIDE.md
├── .github/
│   ├── ISSUE_TEMPLATE/
│   ├── workflows/
│   │   ├── frontend-ci.yml
│   │   └── backend-ci.yml
│   └── pull_request_template.md
├── .editorconfig
├── .gitignore
├── .nvmrc
├── LICENSE
└── README.md
```

---

## Prerequisites

- **Node.js** `22.x` (see `.nvmrc`)
- **npm** `>= 9.x`
- **PostgreSQL** `>= 15.x`

---

## Installation & Setup

### 1. Backend Setup (`backend/`)

```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your PostgreSQL `DATABASE_URL` and a secure `BETTER_AUTH_SECRET`:

```bash
openssl rand -base64 32
```

Generate the Prisma Client:

```bash
npm run db:generate
```

### 2. Frontend Setup (`frontend/`)

```bash
cd frontend
npm install
cp .env.example .env.local
```

Verify `frontend/.env.local` contains:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
```

---

## Development Commands

Run each application in its own terminal:

### Frontend (`http://localhost:3000`)

```bash
cd frontend
npm run dev
```

### Backend (`http://localhost:5000`)

```bash
cd backend
npm run dev
```

Health check endpoint: `http://localhost:5000/api/health`

### Quality & Build Scripts (per application)

Both `frontend/` and `backend/` support:

- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run start` — Start production server
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run TypeScript compiler check
- `npm test` — Run test suite

---

## PostgreSQL & Prisma Setup

1. Ensure PostgreSQL is running and `DATABASE_URL` is set in `backend/.env`.
2. Generate Better Auth tables into `backend/prisma/schema.prisma`:
   ```bash
   cd backend
   npx @better-auth/cli generate --config src/lib/auth.ts --output prisma/schema.prisma
   ```
3. Add domain models to `backend/prisma/schema.prisma` and run migrations:
   ```bash
   npm run db:migrate -- --name init
   npm run db:generate
   ```

---

## Git Workflow & Contribution Guidelines

See [docs/DEVELOPMENT-GUIDE.md](docs/DEVELOPMENT-GUIDE.md) for the full 5-person team workflow, branch naming (`main`, `develop`, `feature/*`), Pull Request rules, and GitHub branch protection setup.
