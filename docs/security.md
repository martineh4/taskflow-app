# TaskFlow — Security

## Guiding Principles

1. **Defense in depth** — multiple independent layers of security; no single point of failure.
2. **Server-side is the security boundary** — client-side checks are UX, not security.
3. **Least privilege** — users and service accounts have the minimum permissions needed.
4. **Secrets never in code** — all credentials live in environment variables, never committed.

---

## Authentication

### Password Handling
- Passwords are **never stored in plaintext**.
- Registration hashes passwords with `bcrypt` (minimum cost factor: 12).
- Login compares the submitted password against the stored hash using `bcrypt.compare()` — timing-safe by design.
- Password reset tokens (if implemented) are single-use, time-limited, and stored as hashes.

### Session Management
- NextAuth manages sessions. The `NEXTAUTH_SECRET` must be a long random string (≥32 bytes) set via environment variable.
- Sessions are signed JWTs or database-backed sessions — never rely on client-supplied session data without signature verification.
- Session expiry is enforced. Tokens are invalidated on logout.

### Brute-Force Protection
- Rate limiting should be applied to `/api/auth/*` endpoints (recommend `rate-limiter-flexible` or an upstream reverse proxy rule).
- Failed login attempts do not reveal whether the email exists (generic error message).

---

## Authorization

### Resource Ownership Checks
Every API route and server action that reads, updates, or deletes a resource must:
1. Retrieve the current session (`getServerSession()`).
2. Query the database to confirm the authenticated user owns or has membership rights to the resource.
3. Return `403 Forbidden` (never `404`) if the check fails — do not leak whether the resource exists to unauthorized users.

### Middleware Protection
- `middleware.ts` matches all `/(dashboard)/**` routes and redirects unauthenticated users to `/login`.
- API routes independently verify sessions — middleware is a UX convenience, not the auth gate.

### Role-Based Access (Teams)
- `Membership.role` is either `OWNER` or `MEMBER`.
- Only `OWNER` can invite members, remove members, rename the team, or delete the team.
- All role checks happen server-side against the database record.

---

## File Uploads

### Storage Location
- Uploaded files are stored in `uploads/` **outside** the Next.js `public/` directory.
- Files in `public/` are world-readable with no auth — no user content ever goes there.

### Serving Files
- Files are served only through `GET /api/attachments/[id]`.
- This route verifies the session and confirms the user has access to the parent task before streaming the file.
- The raw filesystem path is never exposed to the client.

### Upload Validation
- File size is limited server-side (reject oversized uploads before writing to disk).
- MIME type is validated against an allowlist (e.g., images, PDFs, text documents).
- Filenames are sanitized — use a UUID-based path internally; the original filename is only stored in the database for display.
- Files are never executed — they are only stored and streamed back.

---

## Secrets and Configuration

| Variable          | Purpose                                      | How to generate                        |
|-------------------|----------------------------------------------|----------------------------------------|
| `DATABASE_URL`    | PostgreSQL connection string                 | Provided by DB host                    |
| `NEXTAUTH_SECRET` | Signs session tokens                         | `openssl rand -base64 32`              |
| `NEXTAUTH_URL`    | Canonical app URL for NextAuth callbacks     | Set to the deployed domain             |

- `.env` is listed in `.gitignore` — never commit it.
- In production, secrets are injected via the hosting platform's secret manager (e.g., Vercel Environment Variables, AWS Secrets Manager).
- The app must fail to start if required environment variables are missing (validate at startup).

---

## Input Validation and Injection Prevention

- All user input is validated server-side with **Zod** before touching the database.
- Prisma uses parameterized queries — SQL injection is not possible through the ORM's query API.
- Never use raw SQL with string interpolation; if raw queries are necessary, use Prisma's `$queryRaw` with tagged template literals (which are parameterized).
- React escapes output by default — no direct `dangerouslySetInnerHTML` with user content.

---

## CSRF Protection

- NextAuth's built-in CSRF token protection covers auth endpoints.
- Server Actions in Next.js App Router are protected by the framework's origin validation.
- For any custom form submissions hitting API routes, validate the `Origin` / `Referer` header or use NextAuth's CSRF token.

---

## HTTP Security Headers

Configure the following headers in `next.config.js`:

```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

---

## Dependency Security

- Keep dependencies up to date; run `npm audit` regularly.
- Pin exact versions in `package.json` for production-critical packages.
- Review third-party packages before adding them — prefer well-maintained, widely-used libraries.

---

## Error Handling

- Server errors return generic messages to the client (`"Something went wrong"`) — never stack traces or internal paths.
- Detailed errors are logged server-side only.
- `404` vs `403` usage: unauthenticated requests get `401`, unauthorized but authenticated requests get `403`.
