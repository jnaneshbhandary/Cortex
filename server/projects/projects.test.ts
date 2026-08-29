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
  const directory = mkdtempSync(path.join(os.tmpdir(), 'aog-projects-'))
  const db = createDatabase(path.join(directory, 'test.sqlite'))
  const app = createApp(db)
  databases.push({ close: () => { db.close(); rmSync(directory, { recursive: true, force: true }) } })
  return { app, db }
}
async function signup(app: ReturnType<typeof createApp>, name: string, email: string) {
  const agent = request.agent(app)
  const response = await agent.post('/api/auth/signup').send({ name, email, password: 'a very secure password' })
  assert.equal(response.status, 201)
  return { agent, workspaceId: response.body.workspace.id }
}
afterEach(() => { while (databases.length) databases.pop()!.close() })

describe('workspace-scoped project API', () => {
  it('creates, lists, updates, archives, and persists a project for an authenticated workspace', async () => {
    const { app, db } = setup()
    const account = await signup(app, 'Ada Lovelace', 'ada-projects@example.com')
    assert.deepEqual((await account.agent.get('/api/projects')).body.projects, [])
    const unauthenticated = await request(app).post('/api/projects').send({ name: 'No session' })
    assert.equal(unauthenticated.status, 401)
    const invalid = await account.agent.post('/api/projects').send({ name: '   ' })
    assert.equal(invalid.status, 400)
    const created = await account.agent.post('/api/projects').send({ name: 'My AI Assistant', description: 'A useful assistant.' })
    assert.equal(created.status, 201)
    assert.deepEqual(created.body.project, { id: created.body.project.id, workspaceId: account.workspaceId, name: 'My AI Assistant', slug: 'my-ai-assistant', description: 'A useful assistant.', status: 'active', createdAt: created.body.project.createdAt, updatedAt: created.body.project.updatedAt })
    const duplicate = await account.agent.post('/api/projects').send({ name: 'My AI Assistant' })
    assert.equal(duplicate.body.project.slug, 'my-ai-assistant-2')
    const list = await account.agent.get('/api/projects')
    assert.equal(list.body.projects.length, 2)
    const updated = await account.agent.patch(`/api/projects/${created.body.project.id}`).send({ name: 'Assistant Core', description: null, workspaceId: 'attacker-value', status: 'archived' })
    assert.equal(updated.status, 200)
    assert.equal(updated.body.project.slug, 'assistant-core')
    assert.equal(updated.body.project.description, null)
    assert.equal(updated.body.project.status, 'active')
    const archived = await account.agent.post(`/api/projects/${created.body.project.id}/archive`)
    assert.equal(archived.body.project.status, 'archived')
    assert.equal((db.prepare('SELECT status FROM projects WHERE id = ?').get(created.body.project.id) as { status: string }).status, 'archived')
    assert.equal((await account.agent.get(`/api/projects/${created.body.project.id}`)).body.project.status, 'archived')
  })

  it('isolates projects between workspaces and hides unknown project ids', async () => {
    const { app } = setup()
    const accountA = await signup(app, 'User A', 'a-isolation@example.com')
    const accountB = await signup(app, 'User B', 'b-isolation@example.com')
    const projectA = (await accountA.agent.post('/api/projects').send({ name: 'Project A' })).body.project
    const projectB = (await accountB.agent.post('/api/projects').send({ name: 'Project B' })).body.project
    assert.equal((await accountA.agent.get(`/api/projects/${projectA.id}`)).status, 200)
    assert.equal((await accountB.agent.get(`/api/projects/${projectB.id}`)).status, 200)
    for (const operation of [
      () => accountA.agent.get(`/api/projects/${projectB.id}`),
      () => accountA.agent.patch(`/api/projects/${projectB.id}`).send({ name: 'Hijacked' }),
      () => accountA.agent.post(`/api/projects/${projectB.id}/archive`),
      () => accountB.agent.get(`/api/projects/${projectA.id}`),
    ]) assert.equal((await operation()).status, 404)
    assert.equal((await accountA.agent.get('/api/projects')).body.projects.every((project: { id: string }) => project.id !== projectB.id), true)
    assert.equal((await accountB.agent.get('/api/projects')).body.projects.every((project: { id: string }) => project.id !== projectA.id), true)
    assert.equal((await accountA.agent.get('/api/projects/not-real')).status, 404)
  })
})
