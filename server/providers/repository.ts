import { randomUUID } from 'node:crypto'
import type { SqliteDatabase } from '../db'
import { decryptCredential, encryptCredential, type EncryptedCredential } from './encryption'
import type { CreateProviderInput, UpdateProviderInput } from './validation'

export type ProviderRecord = { id: string; project_id: string; type: 'openai' | 'anthropic' | 'google' | 'local'; name: string; status: 'connected' | 'disconnected' | 'error'; credential_ciphertext: string | null; credential_nonce: string | null; credential_auth_tag: string | null; credential_key_version: string | null; created_at: number; updated_at: number; last_tested_at: number | null; last_test_status: 'success' | 'failed' | 'unavailable' | null }
export type SafeProvider = { id: string; projectId: string; type: ProviderRecord['type']; name: string; status: ProviderRecord['status']; credentialConfigured: boolean; createdAt: string; updatedAt: string; lastTestedAt: string | null; lastTestStatus: ProviderRecord['last_test_status'] }

const selectFields = 'id, project_id, type, name, status, credential_ciphertext, credential_nonce, credential_auth_tag, credential_key_version, created_at, updated_at, last_tested_at, last_test_status'
const joinedSelectFields = 'p.id, p.project_id, p.type, p.name, p.status, p.credential_ciphertext, p.credential_nonce, p.credential_auth_tag, p.credential_key_version, p.created_at, p.updated_at, p.last_tested_at, p.last_test_status'
const toIso = (value: number | null) => value === null ? null : new Date(value).toISOString()
export const toSafeProvider = (provider: ProviderRecord): SafeProvider => ({ id: provider.id, projectId: provider.project_id, type: provider.type, name: provider.name, status: provider.status, credentialConfigured: Boolean(provider.credential_ciphertext), createdAt: new Date(provider.created_at).toISOString(), updatedAt: new Date(provider.updated_at).toISOString(), lastTestedAt: toIso(provider.last_tested_at), lastTestStatus: provider.last_test_status })
const toEncryptedRecord = (value: EncryptedCredential) => ({ ciphertext: value.ciphertext, nonce: value.nonce, authTag: value.authTag, keyVersion: value.version })

export function projectBelongsToWorkspace(db: SqliteDatabase, workspaceId: string, projectId: string) { return Boolean(db.prepare('SELECT id FROM projects WHERE id = ? AND workspace_id = ?').get(projectId, workspaceId)) }

export function listProviders(db: SqliteDatabase, workspaceId: string, projectId: string) {
  if (!projectBelongsToWorkspace(db, workspaceId, projectId)) return null
  return (db.prepare(`SELECT ${selectFields} FROM providers WHERE project_id = ? ORDER BY created_at DESC`).all(projectId) as ProviderRecord[]).map(toSafeProvider)
}

export function findProvider(db: SqliteDatabase, workspaceId: string, projectId: string, providerId: string) {
  const provider = db.prepare(`SELECT ${joinedSelectFields} FROM providers p JOIN projects pr ON pr.id = p.project_id WHERE p.id = ? AND p.project_id = ? AND pr.workspace_id = ?`).get(providerId, projectId, workspaceId) as ProviderRecord | undefined
  return provider ? provider : null
}

export function createProvider(db: SqliteDatabase, workspaceId: string, projectId: string, input: CreateProviderInput) {
  if (!projectBelongsToWorkspace(db, workspaceId, projectId)) return null
  const encrypted = input.apiKey ? toEncryptedRecord(encryptCredential(input.apiKey)) : null; const now = Date.now(); const id = randomUUID()
  db.prepare(`INSERT INTO providers (${selectFields.replaceAll(', ', ', ')}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(id, projectId, input.type, input.name, 'disconnected', encrypted?.ciphertext ?? null, encrypted?.nonce ?? null, encrypted?.authTag ?? null, encrypted?.keyVersion ?? null, now, now, null, null)
  return toSafeProvider(findProvider(db, workspaceId, projectId, id)!)
}

export function updateProvider(db: SqliteDatabase, workspaceId: string, projectId: string, providerId: string, input: UpdateProviderInput) {
  const current = findProvider(db, workspaceId, projectId, providerId); if (!current) return null
  const name = input.name ?? current.name; let credentialValues: ReturnType<typeof toEncryptedRecord> | null | undefined
  if (Object.prototype.hasOwnProperty.call(input, 'apiKey')) credentialValues = input.apiKey ? toEncryptedRecord(encryptCredential(input.apiKey)) : null
  const now = Date.now()
  if (credentialValues !== undefined) db.prepare('UPDATE providers SET name = ?, credential_ciphertext = ?, credential_nonce = ?, credential_auth_tag = ?, credential_key_version = ?, status = ?, last_tested_at = NULL, last_test_status = NULL, updated_at = ? WHERE id = ? AND project_id = ?').run(name, credentialValues?.ciphertext ?? null, credentialValues?.nonce ?? null, credentialValues?.authTag ?? null, credentialValues?.keyVersion ?? null, 'disconnected', now, providerId, projectId)
  else db.prepare('UPDATE providers SET name = ?, updated_at = ? WHERE id = ? AND project_id = ?').run(name, now, providerId, projectId)
  return toSafeProvider(findProvider(db, workspaceId, projectId, providerId)!)
}

export function deleteProvider(db: SqliteDatabase, workspaceId: string, projectId: string, providerId: string) {
  const provider = findProvider(db, workspaceId, projectId, providerId); if (!provider) return false
  db.prepare('DELETE FROM providers WHERE id = ? AND project_id = ?').run(providerId, projectId); return true
}

export function getProviderCredential(db: SqliteDatabase, provider: ProviderRecord) {
  if (!provider.credential_ciphertext || !provider.credential_nonce || !provider.credential_auth_tag || !provider.credential_key_version) return null
  return decryptCredential({ version: provider.credential_key_version, ciphertext: provider.credential_ciphertext, nonce: provider.credential_nonce, authTag: provider.credential_auth_tag })
}

export function recordProviderTest(db: SqliteDatabase, providerId: string, result: { status: 'success' | 'failed' | 'unavailable' }) {
  const now = Date.now(); const connectionStatus = result.status === 'success' ? 'connected' : result.status === 'failed' ? 'error' : 'disconnected'
  db.prepare('UPDATE providers SET status = ?, last_tested_at = ?, last_test_status = ?, updated_at = ? WHERE id = ?').run(connectionStatus, now, result.status, now, providerId)
}
