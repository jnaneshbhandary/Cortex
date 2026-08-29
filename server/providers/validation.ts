export type ProviderType = 'openai' | 'anthropic' | 'google' | 'local'

const providerTypes = new Set<ProviderType>(['openai', 'anthropic', 'google', 'local'])
export type CreateProviderInput = { type: ProviderType; name: string; apiKey?: string | null }
export type UpdateProviderInput = { name?: string; apiKey?: string | null }

function text(value: unknown) { return typeof value === 'string' ? value.trim() : '' }
function validType(value: unknown): value is ProviderType { return typeof value === 'string' && providerTypes.has(value as ProviderType) }

export function validateCreateProvider(input: unknown): { valid: true; value: CreateProviderInput } | { valid: false; code: string; message: string } {
  if (!input || typeof input !== 'object') return { valid: false, code: 'VALIDATION_ERROR', message: 'Request body is required.' }
  const body = input as Record<string, unknown>; const name = text(body.name); const apiKey = body.apiKey == null ? null : text(body.apiKey)
  if (!validType(body.type)) return { valid: false, code: 'INVALID_PROVIDER_TYPE', message: 'Choose a supported provider.' }
  if (!name || name.length > 80) return { valid: false, code: 'INVALID_PROVIDER_NAME', message: 'Provider name is required and must be 80 characters or fewer.' }
  if (body.type !== 'local' && !apiKey) return { valid: false, code: 'INVALID_CREDENTIAL', message: 'A provider credential is required.' }
  if (apiKey && apiKey.length > 500) return { valid: false, code: 'INVALID_CREDENTIAL', message: 'Provider credential is too long.' }
  return { valid: true, value: { type: body.type, name, apiKey: apiKey || null } }
}

export function validateUpdateProvider(input: unknown): { valid: true; value: UpdateProviderInput } | { valid: false; code: string; message: string } {
  if (!input || typeof input !== 'object') return { valid: false, code: 'VALIDATION_ERROR', message: 'Request body is required.' }
  const body = input as Record<string, unknown>; const value: UpdateProviderInput = {}
  if (Object.prototype.hasOwnProperty.call(body, 'name')) { const name = text(body.name); if (!name || name.length > 80) return { valid: false, code: 'INVALID_PROVIDER_NAME', message: 'Provider name must be between 1 and 80 characters.' }; value.name = name }
  if (Object.prototype.hasOwnProperty.call(body, 'apiKey')) { if (body.apiKey !== null && typeof body.apiKey !== 'string') return { valid: false, code: 'INVALID_CREDENTIAL', message: 'Provider credential must be text or null.' }; const apiKey = body.apiKey === null ? null : text(body.apiKey); if (apiKey && apiKey.length > 500) return { valid: false, code: 'INVALID_CREDENTIAL', message: 'Provider credential is too long.' }; value.apiKey = apiKey }
  if (Object.keys(value).length === 0) return { valid: false, code: 'VALIDATION_ERROR', message: 'Provide a provider name or new credential.' }
  return { valid: true, value }
}
