import path from 'node:path'

try { process.loadEnvFile?.() } catch { /* Environment variables may be supplied by the host process. */ }

export const config = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  appOrigin: process.env.APP_ORIGIN ?? 'http://localhost:5173',
  sessionSecret: process.env.SESSION_SECRET ?? 'development-only-change-me-before-production',
  sessionTtlMs: Number(process.env.SESSION_TTL_DAYS ?? 7) * 24 * 60 * 60 * 1000,
  databasePath: process.env.DATABASE_PATH ?? path.resolve(process.cwd(), 'data/aog.sqlite'),
  cookieName: 'aog_session',
}

if (config.nodeEnv === 'production' && config.sessionSecret === 'development-only-change-me-before-production') {
  throw new Error('SESSION_SECRET must be set in production')
}
if (config.nodeEnv === 'production' && !process.env.PROVIDER_ENCRYPTION_KEY) {
  throw new Error('PROVIDER_ENCRYPTION_KEY must be set in production')
}
