import type { Project } from '../../types'

export class ProjectsApiError extends Error {
  code: string
  status: number
  constructor(code: string, message: string, status: number) { super(message); this.name = 'ProjectsApiError'; this.code = code; this.status = status }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...options, credentials: 'include', headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) } })
  const payload = await response.json().catch(() => ({})) as { error?: { code?: string; message?: string } }
  if (!response.ok) throw new ProjectsApiError(payload.error?.code ?? 'REQUEST_FAILED', payload.error?.message ?? 'Unable to complete project request.', response.status)
  return payload as T
}

export const projectsApi = {
  getProjects: () => request<{ projects: Project[] }>('/api/projects'),
  createProject: (input: { name: string; description?: string | null }) => request<{ project: Project }>('/api/projects', { method: 'POST', body: JSON.stringify(input) }),
  getProject: (projectId: string) => request<{ project: Project }>(`/api/projects/${encodeURIComponent(projectId)}`),
  updateProject: (projectId: string, input: { name?: string; description?: string | null }) => request<{ project: Project }>(`/api/projects/${encodeURIComponent(projectId)}`, { method: 'PATCH', body: JSON.stringify(input) }),
  archiveProject: (projectId: string) => request<{ project: Project }>(`/api/projects/${encodeURIComponent(projectId)}/archive`, { method: 'POST' }),
}
