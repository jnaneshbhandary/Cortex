import { randomUUID } from 'node:crypto'
import type { Express, Request, Response } from 'express'
import type { SqliteDatabase } from '../db'
import { config } from '../config'
import { hashPassword, verifyPassword } from './passwords'
import { clearSessionCookie, createSession, findAuthContext, getCookieToken, revokeSession, setSessionCookie, safeUser } from './sessions'
import { validateCredentials } from './validation'

type RateState = { count: number; resetAt: number }
function isRateLimited(request: Request, attempts: Map<string, RateState>) {
  const key = request.ip || request.socket.remoteAddress || 'unknown'
  const now = Date.now(); const current = attempts.get(key)
  if (!current || current.resetAt <= now) { attempts.set(key, { count: 1, resetAt: now + 60_000 }); return false }
  current.count += 1
  return current.count > 12
}
function error(response: Response, status: number, code: string, message: string) { return response.status(status).json({ error: { code, message } }) }
function sameOrigin(request: Request) { const origin = request.headers.origin; return !origin || origin === config.appOrigin }

export function registerAuthRoutes(app: Express, db: SqliteDatabase) {
  const attempts = new Map<string, RateState>()
  app.post('/api/auth/signup', async (request, response, next) => {
    try {
      if (!sameOrigin(request)) return error(response, 403, 'ORIGIN_MISMATCH', 'Request origin is not allowed.')
      if (isRateLimited(request, attempts)) return error(response, 429, 'RATE_LIMITED', 'Too many authentication attempts. Try again shortly.')
      const validation = validateCredentials(request.body, true)
      if (!validation.valid) return error(response, 400, 'VALIDATION_ERROR', validation.message)
      const { name, email, password } = validation.value
      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email)
      if (existing) return error(response, 409, 'EMAIL_IN_USE', 'Unable to create an account with those details.')
      const now = Date.now(); const userId = randomUUID(); const workspaceId = randomUUID()
      const passwordHash = await hashPassword(password)
      db.exec('BEGIN')
      try {
        db.prepare('INSERT INTO users (id, email, password_hash, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)').run(userId, email, passwordHash, name, now, now)
        db.prepare('INSERT INTO workspaces (id, name, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)').run(workspaceId, `${name}'s workspace`, userId, now, now)
        db.exec('COMMIT')
      } catch (cause) { db.exec('ROLLBACK'); throw cause }
      const session = createSession(db, userId); setSessionCookie(response, session.rawToken, session.expiresAt)
      const user = db.prepare('SELECT id, email, name, created_at, updated_at FROM users WHERE id = ?').get(userId) as { id: string; email: string; name: string; created_at: number; updated_at: number }
      const workspace = db.prepare('SELECT id, name, owner_id, created_at, updated_at FROM workspaces WHERE id = ?').get(workspaceId) as { id: string; name: string; owner_id: string; created_at: number; updated_at: number }
      return response.status(201).json({ user: safeUser(user), workspace: { id: workspace.id, name: workspace.name, ownerId: workspace.owner_id, createdAt: new Date(workspace.created_at).toISOString(), updatedAt: new Date(workspace.updated_at).toISOString() } })
    } catch (cause) { next(cause) }
  })

  app.post('/api/auth/login', async (request, response, next) => {
    try {
      if (!sameOrigin(request)) return error(response, 403, 'ORIGIN_MISMATCH', 'Request origin is not allowed.')
      if (isRateLimited(request, attempts)) return error(response, 429, 'RATE_LIMITED', 'Too many authentication attempts. Try again shortly.')
      const validation = validateCredentials(request.body, false)
      if (!validation.valid) return error(response, 400, 'VALIDATION_ERROR', validation.message)
      const { email, password } = validation.value
      const user = db.prepare('SELECT id, email, name, password_hash, created_at, updated_at FROM users WHERE email = ?').get(email) as { id: string; email: string; name: string; password_hash: string; created_at: number; updated_at: number } | undefined
      if (!user || !(await verifyPassword(password, user.password_hash))) return error(response, 401, 'INVALID_CREDENTIALS', 'Invalid email or password.')
      const session = createSession(db, user.id); setSessionCookie(response, session.rawToken, session.expiresAt)
      const auth = findAuthContext(db, session.rawToken)
      return response.json({ user: safeUser(user), workspace: auth!.workspace })
    } catch (cause) { next(cause) }
  })

  app.post('/api/auth/logout', (request, response, next) => {
    try { if (!sameOrigin(request)) return error(response, 403, 'ORIGIN_MISMATCH', 'Request origin is not allowed.'); revokeSession(db, getCookieToken(request.headers.cookie)); clearSessionCookie(response); return response.json({ success: true }) } catch (cause) { next(cause) }
  })

  app.get('/api/auth/me', (request, response) => {
    const auth = findAuthContext(db, getCookieToken(request.headers.cookie))
    if (!auth) return error(response, 401, 'UNAUTHENTICATED', 'Authentication required.')
    return response.json({ user: auth.user, workspace: auth.workspace })
  })
}
