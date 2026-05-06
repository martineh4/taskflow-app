# TaskFlow — Architecture

## High-Level Overview

TaskFlow follows a **server-first** architecture using Next.js 14 App Router. Most data fetching happens in React Server Components, mutations go through Server Actions or API route handlers, and client-side state is managed with Zustand only where interactivity requires it.

```
Browser
  └── Next.js App Router (React Server Components + Client Components)
        ├── Server Actions / API Routes (business logic + auth checks)
        └── Prisma ORM
              └── PostgreSQL
```

---

## Layer Breakdown

### 1. Presentation Layer — `app/`
- **Server Components** (default): Fetch data directly via Prisma; no client JS overhead.
- **Client Components** (`"use client"`): Used only for interactive UI — forms, modals, drag-and-drop, real-time updates.
- Route groups:
  - `(auth)/` — public routes: `/login`, `/register`
  - `(dashboard)/` — protected routes: all task and team pages, wrapped in a layout that enforces authentication via NextAuth session.

### 2. API Layer — `app/api/`
- REST-style API routes for operations that need to be called from the client or external services.
- Every handler validates the session before touching any data.
- File upload endpoint streams files to `uploads/` and returns a reference ID — never a raw path.

### 3. Business Logic — `lib/`
- `lib/db.ts` — singleton Prisma client.
- `lib/auth.ts` — NextAuth configuration (providers, callbacks, session strategy).
- `lib/file-store.ts` — utilities for writing/reading uploaded files from `uploads/`.
- `lib/permissions.ts` — reusable ownership/membership checks used across routes and server actions.

### 4. Database Layer — `prisma/`
- Single `schema.prisma` defines all models.
- Migrations are versioned and applied with `prisma migrate dev` / `prisma migrate deploy`.

### 5. State Layer — `store/`
- Zustand stores hold transient UI state: current task filters, open modals, optimistic updates.
- Zustand is **not** used as a cache for server data — that responsibility stays with React Server Components and SWR/fetch where needed.

---

## Data Models (Summary)

| Model      | Key Fields                                              | Relations                          |
|------------|---------------------------------------------------------|------------------------------------|
| User       | id, email, passwordHash, name, createdAt               | owns Tasks, belongs to Teams       |
| Task       | id, title, description, status, dueDate, ownerId       | belongs to User, belongs to Team   |
| Team       | id, name, ownerId                                       | has many Members, has many Tasks   |
| Membership | id, userId, teamId, role (OWNER/MEMBER)                | joins User ↔ Team                  |
| Attachment | id, taskId, uploadedById, filename, storagePath        | belongs to Task, belongs to User   |

---

## Authentication Flow

1. User submits credentials on `/login`.
2. NextAuth `CredentialsProvider` verifies password hash with bcrypt.
3. On success, NextAuth issues a signed JWT (or database session — configurable).
4. The session is available in Server Components via `getServerSession()` and in API routes via `getServerSession(req, res, authOptions)`.
5. A middleware (`middleware.ts`) redirects unauthenticated requests to `/login` for all protected routes.

---

## File Upload Flow

1. Client selects a file and POSTs it to `POST /api/attachments`.
2. The API route verifies the user's session and that they have access to the target task.
3. The file is written to `uploads/<uuid>/<original-filename>` on the server filesystem.
4. A database record (`Attachment`) is created linking the task, the uploader, and the storage path.
5. The client never receives the raw storage path — only an attachment ID.
6. `GET /api/attachments/[id]` verifies ownership, then streams the file from disk with the correct `Content-Type`.

---

## Authorization Model

- **Task ownership**: Only the task owner or a team member with appropriate role can view/edit/delete a task.
- **Team membership**: Only team members can see team tasks. Only the team owner can invite/remove members.
- **File access**: Only users with access to the parent task can download the attachment.
- All checks are enforced **server-side** — client-side UI hiding is a convenience, not a security boundary.

---

## Deployment Considerations

- Environment variables are required at runtime (see CLAUDE.md).
- The `uploads/` directory must be writable by the Node.js process and persisted across deployments (use a volume or cloud storage in production).
- Run `prisma migrate deploy` (not `dev`) in production CI/CD.
