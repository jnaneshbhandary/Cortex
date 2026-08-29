import { randomUUID } from 'node:crypto'
import type { SqliteDatabase } from '../db'
import type { CreateProjectInput, UpdateProjectInput } from './validation'

export type ProjectStatus = 'active' | 'archived'
export type ProjectRecord = { id: string; workspace_id: string; name: string; slug: string; description: string | null; status: ProjectStatus; created_at: number; updated_at: number }
export type SafeProject = { id: string; workspaceId: string; name: string; slug: string; description: string | null; status: ProjectStatus; createdAt: string; updatedAt: string }

const toSafeProject = (project: ProjectRecord): SafeProject => ({ id: project.id, workspaceId: project.workspace_id, name: project.name, slug: project.slug, description: project.description, status: project.status, createdAt: new Date(project.created_at).toISOString(), updatedAt: new Date(project.updated_at).toISOString() })

function slugify(name: string) {
  const slug = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/g, '')
  return slug || 'project'
}

function uniqueSlug(db: SqliteDatabase, workspaceId: string, name: string, projectId?: string) {
  const base = slugify(name); let candidate = base; let suffix = 2
  while (true) {
    const row = projectId
      ? db.prepare('SELECT id FROM projects WHERE workspace_id = ? AND slug = ? AND id != ?').get(workspaceId, candidate, projectId)
      : db.prepare('SELECT id FROM projects WHERE workspace_id = ? AND slug = ?').get(workspaceId, candidate)
    if (!row) return candidate
    candidate = `${base}-${suffix}`; suffix += 1
  }
}

export function listProjects(db: SqliteDatabase, workspaceId: string) {
  return (db.prepare('SELECT id, workspace_id, name, slug, description, status, created_at, updated_at FROM projects WHERE workspace_id = ? ORDER BY CASE status WHEN \'active\' THEN 0 ELSE 1 END, created_at DESC').all(workspaceId) as ProjectRecord[]).map(toSafeProject)
}

export function findProject(db: SqliteDatabase, workspaceId: string, projectId: string) {
  const project = db.prepare('SELECT id, workspace_id, name, slug, description, status, created_at, updated_at FROM projects WHERE workspace_id = ? AND id = ?').get(workspaceId, projectId) as ProjectRecord | undefined
  return project ? toSafeProject(project) : null
}

export function createProject(db: SqliteDatabase, workspaceId: string, input: CreateProjectInput) {
  const now = Date.now(); const id = randomUUID(); const slug = uniqueSlug(db, workspaceId, input.name)
  db.prepare('INSERT INTO projects (id, workspace_id, name, slug, description, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, workspaceId, input.name, slug, input.description ?? null, 'active', now, now)
  return findProject(db, workspaceId, id)!
}

export function updateProject(db: SqliteDatabase, workspaceId: string, projectId: string, input: UpdateProjectInput) {
  const current = db.prepare('SELECT id, workspace_id, name, slug, description, status, created_at, updated_at FROM projects WHERE workspace_id = ? AND id = ?').get(workspaceId, projectId) as ProjectRecord | undefined
  if (!current) return null
  const name = input.name ?? current.name; const slug = input.name && input.name !== current.name ? uniqueSlug(db, workspaceId, input.name, projectId) : current.slug
  const description = input.description === undefined ? current.description : input.description
  db.prepare('UPDATE projects SET name = ?, slug = ?, description = ?, updated_at = ? WHERE workspace_id = ? AND id = ?').run(name, slug, description, Date.now(), workspaceId, projectId)
  return findProject(db, workspaceId, projectId)
}

export function archiveProject(db: SqliteDatabase, workspaceId: string, projectId: string) {
  const result = db.prepare('UPDATE projects SET status = \'archived\', updated_at = ? WHERE workspace_id = ? AND id = ?').run(Date.now(), workspaceId, projectId)
  return result.changes ? findProject(db, workspaceId, projectId) : null
}
