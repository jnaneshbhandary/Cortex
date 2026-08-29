import type { ProviderType } from '../validation'

export type ProviderTestResult = { status: 'success' | 'failed' | 'unavailable'; reason: string }
export interface ProviderAdapter { type: ProviderType; testConnection(credential: string | null): Promise<ProviderTestResult> }

function unavailable(type: ProviderType): ProviderAdapter {
  return { type, async testConnection() { return { status: 'unavailable', reason: `${type} connection testing is not configured in this environment.` } } }
}

export const providerAdapters: Record<ProviderType, ProviderAdapter> = {
  openai: unavailable('openai'),
  anthropic: unavailable('anthropic'),
  google: unavailable('google'),
  local: unavailable('local'),
}
