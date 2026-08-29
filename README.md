# AI Optimization Gateway

Frontend and authentication foundation for the AI Optimization Gateway. The public machine walkthrough and the control room remain simulation-only; authentication, sessions, user identity, and workspaces are persistent server-side features.

## Stack

- React + TypeScript + Vite for the existing frontend
- Express 5 for the API server
- Node 24 built-in `node:sqlite` for persistent SQLite storage
- Node `crypto.scrypt` for password hashing
- Opaque HttpOnly cookie sessions

Node 24 or newer is required because the SQLite adapter uses the built-in `node:sqlite` module.

## Local setup

```bash
npm install
Copy-Item .env.example .env
npm run db:migrate
npm run dev
```

`npm run dev` starts Vite on `http://localhost:5173` and the API on `http://localhost:4000`. Vite proxies `/api` requests to the API server. The database is created at `./data/aog.sqlite` by default and is ignored by git.

For a production-like server start:

```bash
$env:NODE_ENV = 'production'
$env:SESSION_SECRET = 'use-a-long-random-secret-here'
npm run db:migrate
npm run dev:server
```

## Environment variables

See [.env.example](.env.example). Required in production:

- `SESSION_SECRET`: long random server-only secret used when hashing session tokens
- `DATABASE_PATH`: SQLite file location
- `APP_ORIGIN`: allowed browser origin for mutating auth requests
- `PORT`: API port
- `SESSION_TTL_DAYS`: session lifetime, seven days by default
- `PROVIDER_ENCRYPTION_KEY`: 32-byte base64 or 64-character hex key used for AES-256-GCM credential encryption. Generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and keep it server-side.

## Authentication API

- `POST /api/auth/signup` creates a user, default workspace, and session.
- `POST /api/auth/login` verifies credentials and creates a session.
- `POST /api/auth/logout` revokes the current session and clears the cookie.
- `GET /api/auth/me` restores the current authenticated user and workspace.

Responses never include passwords, password hashes, or raw session tokens. The browser uses `credentials: include`; no authentication token is stored in localStorage.

## Project API

Projects are scoped to the authenticated user's default workspace. The server never accepts a client-selected workspace for project writes or lookups.

- `GET /api/projects` lists the workspace's projects.
- `POST /api/projects` creates an active project and generates a workspace-unique slug.
- `GET /api/projects/:projectId` returns a project only from the current workspace.
- `PATCH /api/projects/:projectId` updates only name and description.
- `POST /api/projects/:projectId/archive` archives without deleting the row.

The `projects` table is added by `server/migrations/002_projects.sql`. The frontend project selector persists only the active project ID as a convenience preference; authorization remains entirely server-side.

## Verification

```bash
npm run typecheck
npm test
npm run build
```

The auth tests use isolated temporary SQLite files and cover signup validation, duplicate accounts, password hashing, login errors, session restoration, expiry, logout, and revocation.
