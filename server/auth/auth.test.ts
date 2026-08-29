import { afterEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { createApp } from '../app'
import { createDatabase } from '../db'

const databases: Array<{ close: () => void }> = []
function setup() {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'aog-auth-'))
  const db = createDatabase(path.join(directory, 'test.sqlite'))
  const app = createApp(db)
  databases.push({ close: () => { db.close(); rmSync(directory, { recursive: true, force: true }) } })
  return { app, db }
}
afterEach(() => { while (databases.length) databases.pop()!.close() })

describe('authentication API', () => {
  it('signs up with a hashed password, workspace, session, and safe response', async () => {
    const { app, db } = setup()
    const response = await request(app).post('/api/auth/signup').send({ name: 'Ada Lovelace', email: ' Ada@Example.com ', password: 'correct horse battery staple' })
    assert.equal(response.status, 201)
    assert.deepEqual(response.body.user, { id: response.body.user.id, name: 'Ada Lovelace', email: 'ada@example.com', createdAt: response.body.user.createdAt, updatedAt: response.body.user.updatedAt })
    assert.equal(response.body.user.passwordHash, undefined)
    assert.deepEqual(response.body.workspace, { id: response.body.workspace.id, name: "Ada Lovelace's workspace", ownerId: response.body.user.id, createdAt: response.body.workspace.createdAt, updatedAt: response.body.workspace.updatedAt })
    assert.match(response.headers['set-cookie'][0], /aog_session=/)
    const stored = db.prepare('SELECT password_hash FROM users WHERE email = ?').get('ada@example.com') as { password_hash: string }
    assert.match(stored.password_hash, /^scrypt:\d+:/)
    assert.equal((db.prepare('SELECT COUNT(*) AS count FROM sessions').get() as { count: number }).count, 1)
  })

  it('rejects duplicate email, invalid email, and weak passwords', async () => {
    const { app } = setup()
    await request(app).post('/api/auth/signup').send({ name: 'First', email: 'first@example.com', password: 'long enough password' })
    const duplicate = await request(app).post('/api/auth/signup').send({ name: 'Other', email: 'FIRST@example.com', password: 'long enough password' })
    const invalidEmail = await request(app).post('/api/auth/signup').send({ name: 'Other', email: 'not-an-email', password: 'long enough password' })
    const weak = await request(app).post('/api/auth/signup').send({ name: 'Other', email: 'other@example.com', password: 'short' })
    assert.equal(duplicate.status, 409); assert.equal(duplicate.body.error.code, 'EMAIL_IN_USE')
    assert.equal(invalidEmail.status, 400); assert.equal(weak.status, 400)
  })

  it('logs in with valid credentials and uses a generic invalid-credentials error', async () => {
    const { app } = setup()
    await request(app).post('/api/auth/signup').send({ name: 'Grace Hopper', email: 'grace@example.com', password: 'a very secure password' })
    const agent = request.agent(app)
    const login = await agent.post('/api/auth/login').send({ email: 'GRACE@example.com', password: 'a very secure password' })
    assert.equal(login.status, 200); assert.equal(login.body.user.passwordHash, undefined); assert.match(login.headers['set-cookie'][0], /HttpOnly/)
    const invalid = await request(app).post('/api/auth/login').send({ email: 'grace@example.com', password: 'wrong password' })
    assert.equal(invalid.status, 401); assert.deepEqual(invalid.body.error, { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' })
  })

  it('restores current user, then revokes the session on logout', async () => {
    const { app } = setup(); const agent = request.agent(app)
    await agent.post('/api/auth/signup').send({ name: 'Katherine Johnson', email: 'kj@example.com', password: 'a very secure password' })
    const me = await agent.get('/api/auth/me')
    assert.equal(me.status, 200); assert.equal(me.body.user.email, 'kj@example.com'); assert.equal(me.body.workspace.ownerId, me.body.user.id)
    const logout = await agent.post('/api/auth/logout')
    assert.equal(logout.status, 200); assert.match(logout.headers['set-cookie'][0], /Max-Age=0/)
    assert.equal((await agent.get('/api/auth/me')).status, 401)
  })

  it('rejects expired sessions', async () => {
    const { app, db } = setup(); const agent = request.agent(app)
    await agent.post('/api/auth/signup').send({ name: 'Tim Berners-Lee', email: 'tim@example.com', password: 'a very secure password' })
    db.prepare('UPDATE sessions SET expires_at = ?').run(Date.now() - 1)
    assert.equal((await agent.get('/api/auth/me')).status, 401)
  })
})
