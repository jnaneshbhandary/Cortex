import { createHash, randomBytes, randomUUID } from 'node:crypto'
import type { Response } from 'express'
import type { SqliteDatabase } from '../db'
import { config } from '../config'

export type SafeUser = { id: string; email: string; name: string; createdAt: string; updatedAt: string }
export type Workspace = { id: string; name: string; ownerId: string; createdAt: string; updatedAt: string }
export type AuthContext = { user: SafeUser; workspace: Workspace; sessionId: string }

const toIso = (value: number) => new Date(value).toISOString()
const hashToken = (token: string) => createHash('sha256').update(`${config.sessionSecret}:${token}`).digest('hex')

export function safeUser(row: { id: string; email: string; name: string; created_at: number; updated_at: number }): SafeUser {
  return { id: row.id, email: row.email, name: row.name, createdAt: toIso(row.created_at), updatedAt: toIso(row.updated_at) }
}

export function getCookieToken(cookieHeader: string | undefined) {
  const value = cookieHeader?.split(';').map(part => part.trim()).find(part => part.startsWith(`${config.cookieName}=`))
  return value ? decodeURIComponent(value.slice(config.cookieName.length + 1)) : undefined
}

export function createSession(db: SqliteDatabase, userId: string) {
  const rawToken = randomBytes(32).toString('base64url')
  const now = Date.now()
  const expiresAt = now + config.sessionTtlMs
  db.prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)').run(randomUUID(), userId, hashToken(rawToken), expiresAt, now)
  return { rawToken, expiresAt }
}

export function setSessionCookie(response: Response, token: string, expiresAt: number) {
  const parts = [`${config.cookieName}=${encodeURIComponent(token)}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Max-Age=${Math.max(0, Math.floor((expiresAt - Date.now()) / 1000))}`]
  if (config.nodeEnv === 'production') parts.push('Secure')
  response.setHeader('Set-Cookie', parts.join('; '))
}

export function clearSessionCookie(response: Response) {
  const parts = [`${config.cookieName}=`, 'Path=/', 'HttpOnly', 'SameSite=Strict', 'Max-Age=0']
  if (config.nodeEnv === 'production') parts.push('Secure')
  response.setHeader('Set-Cookie', parts.join('; '))
}

export function revokeSession(db: SqliteDatabase, token: string | undefined) {
  if (!token) return
  db.prepare('UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL').run(Date.now(), hashToken(token))
}

export function findAuthContext(db: SqliteDatabase, token: string | undefined): AuthContext | null {
  if (!token) return null
  const row = db.prepare(`SELECT s.id AS session_id, u.id, u.email, u.name, u.created_at, u.updated_at,
    w.id AS workspace_id, w.name AS workspace_name, w.owner_id, w.created_at AS workspace_created_at, w.updated_at AS workspace_updated_at
    FROM sessions s JOIN users u ON u.id = s.user_id JOIN workspaces w ON w.owner_id = u.id
    WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ?`).get(hashToken(token), Date.now()) as {
      session_id: string; id: string; email: string; name: string; created_at: number; updated_at: number;
      workspace_id: string; workspace_name: string; owner_id: string; workspace_created_at: number; workspace_updated_at: number
    } | undefined
  if (!row) return null
  return { user: safeUser(row), workspace: { id: row.workspace_id, name: row.workspace_name, ownerId: row.owner_id, createdAt: toIso(row.workspace_created_at), updatedAt: toIso(row.workspace_updated_at) }, sessionId: row.session_id }
}
