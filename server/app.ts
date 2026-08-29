import express, { type ErrorRequestHandler } from 'express'
import type { SqliteDatabase } from './db'
import { registerAuthRoutes } from './auth/routes'
import { registerProjectRoutes } from './projects/routes'
import { registerProviderRoutes } from './providers/routes'

export function createApp(db: SqliteDatabase) {
  const app = express()
  app.disable('x-powered-by')
  app.use((_, response, next) => { response.setHeader('X-Content-Type-Options', 'nosniff'); response.setHeader('Referrer-Policy', 'same-origin'); next() })
  app.use(express.json({ limit: '20kb' }))
  registerAuthRoutes(app, db)
  registerProjectRoutes(app, db)
  registerProviderRoutes(app, db)
  const errorHandler: ErrorRequestHandler = (cause, _request, response, _next) => { console.error(cause); response.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong.' } }) }
  app.use(errorHandler)
  return app
}
