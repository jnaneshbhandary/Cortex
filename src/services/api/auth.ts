import type { AuthUser, Workspace } from '../../types'

export type AuthResponse = { user: AuthUser; workspace: Workspace }
export class AuthApiError extends Error {
  code: string
  status: number
  constructor(code: string, message: string, status: number) { super(message); this.name = 'AuthApiError'; this.code = code; this.status = status }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...options, credentials: 'include', headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) } })
  const payload = await response.json().catch(() => ({})) as { error?: { code?: string; message?: string } }
  if (!response.ok) throw new AuthApiError(payload.error?.code ?? 'REQUEST_FAILED', payload.error?.message ?? 'Unable to complete authentication request.', response.status)
  return payload as T
}

export const authApi = {
  me: () => request<AuthResponse>('/api/auth/me'),
  signup: (input: { name: string; email: string; password: string }) => request<AuthResponse>('/api/auth/signup', { method: 'POST', body: JSON.stringify(input) }),
  login: (input: { email: string; password: string }) => request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(input) }),
  logout: () => request<{ success: true }>('/api/auth/logout', { method: 'POST' }),
}
