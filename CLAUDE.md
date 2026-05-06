# TaskFlow App — CLAUDE.md

## Project Overview
TaskFlow is a team-oriented task management web application. Users can register, log in, create and manage tasks, collaborate in teams, and upload files attached to tasks.

## Tech Stack
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript (strict mode)
- **Database**: PostgreSQL via Prisma ORM
- **Authentication**: NextAuth.js (credentials + session strategy)
- **State Management**: Zustand
- **Styling**: Tailwind CSS
- **File Storage**: Local filesystem outside `public/` (or cloud storage bucket — never public folder)

## Project Structure
```
taskflow-app/
├── app/                    # Next.js App Router pages and API routes
│   ├── api/                # API route handlers
│   ├── (auth)/             # Auth pages (login, register)
│   └── (dashboard)/        # Protected dashboard pages
├── components/             # Reusable React components
├── lib/                    # Shared utilities, db client, auth config
├── prisma/                 # Prisma schema and migrations
├── store/                  # Zustand stores
├── types/                  # Shared TypeScript types
├── uploads/                # File uploads (NOT inside public/)
└── docs/                   # Architecture and security documentation
```

## Build Order
1. Database models (Prisma schema + migrations)
2. Authentication (NextAuth — login, register, session)
3. Task management (create, read, update, delete tasks)
4. Team features (invite members, shared task views)
5. File uploads (attached to tasks, stored outside public/)

## Development Rules
- **Secrets**: All secrets and credentials go in `.env` (never hardcoded). `.env` is gitignored.
- **Authorization**: Every API route and server action must verify the authenticated user owns or has permission to access the resource before returning or mutating data.
- **File uploads**: Store uploaded files in the `uploads/` directory (outside `public/`) and serve them through an authenticated API route. Never expose raw file paths to the client.
- **Type safety**: Use TypeScript strictly — no `any` unless absolutely unavoidable and documented.
- **Commit discipline**: After each feature milestone, commit and push with a concise descriptive message.
- **No scaffolding left behind**: Every generated file must be complete and functional — no TODO stubs left in final code.

## Environment Variables Required
```
DATABASE_URL=
NEXTAUTH_SECRET=
NEXTAUTH_URL=
```

## Commands
```bash
npx prisma migrate dev    # Run migrations in development
npx prisma studio         # Browse database
npm run dev               # Start development server
npm run build             # Production build
npm run lint              # Run ESLint
```
