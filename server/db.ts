import { DatabaseSync } from 'node:sqlite'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

export type SqliteDatabase = DatabaseSync

export function createDatabase(filename = process.env.DATABASE_PATH ?? path.resolve(process.cwd(), 'data/aog.sqlite'), migrationsDirectory = path.resolve(process.cwd(), 'server/migrations')) {
  const db = new DatabaseSync(filename)
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;')
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)')

  const applied = new Set((db.prepare('SELECT version FROM schema_migrations').all() as Array<{ version: string }>).map(row => row.version))
  const migrations = readdirSync(migrationsDirectory).filter(file => file.endsWith('.sql')).sort()
  const applyMigration = (version: string, sql: string) => {
    db.exec('BEGIN')
    try { db.exec(sql); db.prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)').run(version, Date.now()); db.exec('COMMIT') }
    catch (cause) { db.exec('ROLLBACK'); throw cause }
  }
  for (const migration of migrations) {
    if (!applied.has(migration)) applyMigration(migration, readFileSync(path.join(migrationsDirectory, migration), 'utf8'))
  }
  return db
}
