import { afterEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { createApp } from '../app'
import { createDatabase } from '../db'
import { decryptCredential, encryptCredential } from './encryption'

const testKey = '0707070707070707070707070707070707070707070707070707070707070707'
process.env.PROVIDER_ENCRYPTION_KEY = testKey
const databases: Array<{ close: () => void }> = []
function setup() {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'aog-providers-')); const db = createDatabase(path.join(directory, 'test.sqlite')); const app = createApp(db)
  databases.push({ close: () => { db.close(); rmSync(directory, { recursive: true, force: true }) } }); return { app, db }
}
async function account(app: ReturnType<typeof createApp>, name: string, email: string) { const agent = request.agent(app); const response = await agent.post('/api/auth/signup').send({ name, email, password: 'a very secure password' }); assert.equal(response.status, 201); return { agent, workspaceId: response.body.workspace.id } }
async function project(agent: ReturnType<typeof request.agent>, name: string) { const response = await agent.post('/api/projects').send({ name }); assert.equal(response.status, 201); return response.body.project }
afterEach(() => { while (databases.length) databases.pop()!.close() })

describe('project-scoped provider API', () => {
  it('requires authentication for every provider operation', async () => {
    const { app } = setup(); const fakeProject = 'not-a-project'; const fakeProvider = 'not-a-provider'
    assert.equal((await request(app).get(`/api/projects/${fakeProject}/providers`)).status, 401)
    assert.equal((await request(app).post(`/api/projects/${fakeProject}/providers`).send({ type: 'openai', name: 'OpenAI', apiKey: 'secret' })).status, 401)
    assert.equal((await request(app).get(`/api/projects/${fakeProject}/providers/${fakeProvider}`)).status, 401)
    assert.equal((await request(app).patch(`/api/projects/${fakeProject}/providers/${fakeProvider}`).send({ name: 'Updated' })).status, 401)
    assert.equal((await request(app).delete(`/api/projects/${fakeProject}/providers/${fakeProvider}`)).status, 401)
  })

  it('creates, lists, retrieves, tests, updates, and deletes providers without exposing credentials', async () => {
    const { app, db } = setup(); const owner = await account(app, 'Provider Owner', 'provider-owner@example.com'); const projectRecord = await project(owner.agent, 'Coding Assistant'); const secret = 'sk-test-provider-secret-123'
    const invalid = await owner.agent.post(`/api/projects/${projectRecord.id}/providers`).send({ type: 'unsupported', name: 'Nope', apiKey: secret }); assert.equal(invalid.status, 400); assert.equal(invalid.body.error.code, 'INVALID_PROVIDER_TYPE')
    const created = await owner.agent.post(`/api/projects/${projectRecord.id}/providers`).send({ type: 'openai', name: 'OpenAI Production', apiKey: secret })
    assert.equal(created.status, 201); assert.equal(created.body.provider.name, 'OpenAI Production'); assert.equal(created.body.provider.status, 'disconnected'); assert.equal(created.body.provider.credentialConfigured, true); assert.equal(JSON.stringify(created.body).includes(secret), false)
    const stored = db.prepare('SELECT credential_ciphertext, credential_nonce, credential_auth_tag, credential_key_version FROM providers WHERE id = ?').get(created.body.provider.id) as { credential_ciphertext: string; credential_nonce: string; credential_auth_tag: string; credential_key_version: string }
    assert.notEqual(stored.credential_ciphertext, secret); assert.equal(stored.credential_key_version, 'v1'); assert.equal(decryptCredential({ version: stored.credential_key_version, ciphertext: stored.credential_ciphertext, nonce: stored.credential_nonce, authTag: stored.credential_auth_tag }), secret)
    const list = await owner.agent.get(`/api/projects/${projectRecord.id}/providers`); assert.equal(list.status, 200); assert.equal(list.body.providers.length, 1); assert.equal(JSON.stringify(list.body).includes(secret), false)
    const get = await owner.agent.get(`/api/projects/${projectRecord.id}/providers/${created.body.provider.id}`); assert.equal(get.status, 200); assert.equal(JSON.stringify(get.body).includes(secret), false)
    const tested = await owner.agent.post(`/api/projects/${projectRecord.id}/providers/${created.body.provider.id}/test`); assert.equal(tested.status, 200); assert.equal(tested.body.result.status, 'unavailable'); assert.equal(tested.body.provider.lastTestStatus, 'unavailable'); assert.equal(JSON.stringify(tested.body).includes(secret), false)
    const renamed = await owner.agent.patch(`/api/projects/${projectRecord.id}/providers/${created.body.provider.id}`).send({ name: 'OpenAI Primary', apiKey: 'sk-replaced-secret' }); assert.equal(renamed.status, 200); assert.equal(renamed.body.provider.name, 'OpenAI Primary'); assert.equal(JSON.stringify(renamed.body).includes('sk-replaced-secret'), false)
    assert.notEqual((db.prepare('SELECT credential_ciphertext FROM providers WHERE id = ?').get(created.body.provider.id) as { credential_ciphertext: string }).credential_ciphertext, stored.credential_ciphertext)
    const deleted = await owner.agent.delete(`/api/projects/${projectRecord.id}/providers/${created.body.provider.id}`); assert.equal(deleted.status, 200); assert.equal((db.prepare('SELECT COUNT(*) AS count FROM providers WHERE id = ?').get(created.body.provider.id) as { count: number }).count, 0)
  })

  it('isolates providers by workspace and project', async () => {
    const { app } = setup(); const accountA = await account(app, 'User A', 'provider-a@example.com'); const accountB = await account(app, 'User B', 'provider-b@example.com'); const projectA = await project(accountA.agent, 'Project A'); const projectB = await project(accountB.agent, 'Project B'); const providerA = (await accountA.agent.post(`/api/projects/${projectA.id}/providers`).send({ type: 'anthropic', name: 'Anthropic A', apiKey: 'secret-a' })).body.provider; const providerB = (await accountB.agent.post(`/api/projects/${projectB.id}/providers`).send({ type: 'openai', name: 'OpenAI B', apiKey: 'secret-b' })).body.provider
    assert.equal((await accountA.agent.get(`/api/projects/${projectA.id}/providers/${providerA.id}`)).status, 200); assert.equal((await accountB.agent.get(`/api/projects/${projectB.id}/providers/${providerB.id}`)).status, 200)
    for (const operation of [() => accountA.agent.get(`/api/projects/${projectB.id}/providers/${providerB.id}`), () => accountA.agent.patch(`/api/projects/${projectB.id}/providers/${providerB.id}`).send({ name: 'Hijacked' }), () => accountA.agent.delete(`/api/projects/${projectB.id}/providers/${providerB.id}`), () => accountA.agent.get(`/api/projects/${projectA.id}/providers/${providerB.id}`), () => accountB.agent.get(`/api/projects/${projectB.id}/providers/${providerA.id}`)]) assert.equal((await operation()).status, 404)
    const listA = await accountA.agent.get(`/api/projects/${projectA.id}/providers`); const listB = await accountB.agent.get(`/api/projects/${projectB.id}/providers`); assert.deepEqual(listA.body.providers.map((item: { id: string }) => item.id), [providerA.id]); assert.deepEqual(listB.body.providers.map((item: { id: string }) => item.id), [providerB.id])
  })

  it('fails safely when the encryption key is wrong', () => {
    const secret = 'credential-that-must-not-leak'; const encrypted = encryptCredential(secret); const previous = process.env.PROVIDER_ENCRYPTION_KEY; process.env.PROVIDER_ENCRYPTION_KEY = '0808080808080808080808080808080808080808080808080808080808080808'
    assert.throws(() => decryptCredential(encrypted)); process.env.PROVIDER_ENCRYPTION_KEY = previous
  })
})
