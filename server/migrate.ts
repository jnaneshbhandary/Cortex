import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { config } from './config'
import { createDatabase } from './db'

mkdirSync(path.dirname(config.databasePath), { recursive: true })
const db = createDatabase(config.databasePath)
db.close()
console.log(`Database ready at ${config.databasePath}`)
