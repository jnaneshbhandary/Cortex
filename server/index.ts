import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { createApp } from './app'
import { config } from './config'
import { createDatabase } from './db'

mkdirSync(path.dirname(config.databasePath), { recursive: true })
const db = createDatabase(config.databasePath)
const app = createApp(db)
app.listen(config.port, () => console.log(`AI Optimization Gateway API listening on http://localhost:${config.port}`))
