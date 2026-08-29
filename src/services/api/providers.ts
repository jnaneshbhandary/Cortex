import type { Provider, ProviderTestStatus, ProviderType } from '../../types'

export type ProviderInput = { type: ProviderType; name: string; apiKey?: string | null }
export type ProviderTestResponse = { provider: Provider; result: { status: ProviderTestStatus; reason: string } }
export class ProvidersApiError extends Error {
  code: string
  status: number
  constructor(code: string, message: string, status: number) { super(message); this.name = 'ProvidersApiError'; this.code = code; this.status = status }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...options, credentials: 'include', headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) } })
  const payload = await response.json().catch(() => ({})) as { error?: { code?: string; message?: string } }
  if (!response.ok) throw new ProvidersApiError(payload.error?.code ?? 'REQUEST_FAILED', payload.error?.message ?? 'Unable to complete provider request.', response.status)
  return payload as T
}

const path = (projectId: string, providerId?: string) => `/api/projects/${encodeURIComponent(projectId)}/providers${providerId ? `/${encodeURIComponent(providerId)}` : ''}`
export const providersApi = {
  getProviders: (projectId: string) => request<{ providers: Provider[] }>(path(projectId)),
  getProvider: (projectId: string, providerId: string) => request<{ provider: Provider }>(path(projectId, providerId)),
  createProvider: (projectId: string, input: ProviderInput) => request<{ provider: Provider }>(path(projectId), { method: 'POST', body: JSON.stringify(input) }),
  updateProvider: (projectId: string, providerId: string, input: { name?: string; apiKey?: string | null }) => request<{ provider: Provider }>(path(projectId, providerId), { method: 'PATCH', body: JSON.stringify(input) }),
  deleteProvider: (projectId: string, providerId: string) => request<{ success: true }>(path(projectId, providerId), { method: 'DELETE' }),
  testProvider: (projectId: string, providerId: string) => request<ProviderTestResponse>(`${path(projectId, providerId)}/test`, { method: 'POST' }),
}
