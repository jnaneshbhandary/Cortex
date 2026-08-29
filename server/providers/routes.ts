import type { Express, Request, Response } from 'express'
import type { SqliteDatabase } from '../db'
import { requireAuth } from '../auth/middleware'
import { providerAdapters } from './adapters'
import { encryptionConfigured } from './encryption'
import { createProvider, deleteProvider, findProvider, getProviderCredential, listProviders, projectBelongsToWorkspace, recordProviderTest, toSafeProvider, updateProvider } from './repository'
import { validateCreateProvider, validateUpdateProvider } from './validation'

function error(response: Response, status: number, code: string, message: string) { return response.status(status).json({ error: { code, message } }) }
function ids(request: Request) { return { projectId: typeof request.params.projectId === 'string' ? request.params.projectId : '', providerId: typeof request.params.providerId === 'string' ? request.params.providerId : '' } }

export function registerProviderRoutes(app: Express, db: SqliteDatabase) {
  const authenticated = requireAuth(db)
  app.get('/api/projects/:projectId/providers', authenticated, (request, response) => {
    const { projectId } = ids(request); const providers = listProviders(db, request.auth!.workspace.id, projectId)
    return providers ? response.json({ providers }) : error(response, 404, 'PROJECT_NOT_FOUND', 'Project not found.')
  })

  app.post('/api/projects/:projectId/providers', authenticated, (request, response) => {
    const { projectId } = ids(request); const validation = validateCreateProvider(request.body)
    if (!validation.valid) return error(response, 400, validation.code, validation.message)
    if (!projectBelongsToWorkspace(db, request.auth!.workspace.id, projectId)) return error(response, 404, 'PROJECT_NOT_FOUND', 'Project not found.')
    if (!encryptionConfigured() && validation.value.apiKey) return error(response, 503, 'ENCRYPTION_NOT_CONFIGURED', 'Provider credentials are not configured for secure storage.')
    try { return response.status(201).json({ provider: createProvider(db, request.auth!.workspace.id, projectId, validation.value) }) }
    catch (cause) { console.error('Provider creation failed:', cause instanceof Error ? cause.message : 'unknown error'); return error(response, 500, 'INTERNAL_ERROR', 'Unable to create provider.') }
  })

  app.get('/api/projects/:projectId/providers/:providerId', authenticated, (request, response) => {
    const { projectId, providerId } = ids(request); const provider = findProvider(db, request.auth!.workspace.id, projectId, providerId)
    return provider ? response.json({ provider: toSafeProvider(provider) }) : error(response, 404, 'PROVIDER_NOT_FOUND', 'Provider not found.')
  })

  app.patch('/api/projects/:projectId/providers/:providerId', authenticated, (request, response) => {
    const { projectId, providerId } = ids(request); const validation = validateUpdateProvider(request.body)
    if (!validation.valid) return error(response, 400, validation.code, validation.message)
    if (!findProvider(db, request.auth!.workspace.id, projectId, providerId)) return error(response, 404, 'PROVIDER_NOT_FOUND', 'Provider not found.')
    if (Object.prototype.hasOwnProperty.call(validation.value, 'apiKey') && validation.value.apiKey && !encryptionConfigured()) return error(response, 503, 'ENCRYPTION_NOT_CONFIGURED', 'Provider credentials are not configured for secure storage.')
    try { return response.json({ provider: updateProvider(db, request.auth!.workspace.id, projectId, providerId, validation.value) }) }
    catch (cause) { console.error('Provider update failed:', cause instanceof Error ? cause.message : 'unknown error'); return error(response, 500, 'INTERNAL_ERROR', 'Unable to update provider.') }
  })

  app.delete('/api/projects/:projectId/providers/:providerId', authenticated, (request, response) => {
    const { projectId, providerId } = ids(request); const deleted = deleteProvider(db, request.auth!.workspace.id, projectId, providerId)
    return deleted ? response.json({ success: true }) : error(response, 404, 'PROVIDER_NOT_FOUND', 'Provider not found.')
  })

  app.post('/api/projects/:projectId/providers/:providerId/test', authenticated, async (request, response, next) => {
    const { projectId, providerId } = ids(request); const provider = findProvider(db, request.auth!.workspace.id, projectId, providerId)
    if (!provider) return error(response, 404, 'PROVIDER_NOT_FOUND', 'Provider not found.')
    try {
      const adapter = providerAdapters[provider.type]; let credential: string | null
      try { credential = getProviderCredential(db, provider) } catch { return error(response, 503, 'CREDENTIAL_DECRYPTION_FAILED', 'Provider credential could not be decrypted safely.') }
      const result = await adapter.testConnection(credential)
      recordProviderTest(db, providerId, result); const refreshed = findProvider(db, request.auth!.workspace.id, projectId, providerId)!
      return response.json({ provider: toSafeProvider(refreshed), result: { status: result.status, reason: result.reason } })
    } catch (cause) { next(cause) }
  })
}
