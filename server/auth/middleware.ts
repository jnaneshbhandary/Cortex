import type { NextFunction, Request, Response } from 'express'
import type { SqliteDatabase } from '../db'
import { findAuthContext, getCookieToken, type AuthContext } from './sessions'

declare global { namespace Express { interface Request { auth?: AuthContext } } }

export function requireAuth(db: SqliteDatabase) {
  return (request: Request, response: Response, next: NextFunction) => {
    const auth = findAuthContext(db, getCookieToken(request.headers.cookie))
    if (!auth) return response.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Authentication required.' } })
    request.auth = auth
    next()
  }
}
