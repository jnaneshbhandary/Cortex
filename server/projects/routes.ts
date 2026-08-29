import type { Express, Request, Response } from 'express'
import type { SqliteDatabase } from '../db'
import { requireAuth } from '../auth/middleware'
import { archiveProject, createProject, findProject, listProjects, updateProject } from './repository'
import { validateCreateProject, validateUpdateProject } from './validation'

function error(response: Response, status: number, code: string, message: string) { return response.status(status).json({ error: { code, message } }) }
function projectId(request: Request) { return typeof request.params.projectId === 'string' ? request.params.projectId : '' }

export function registerProjectRoutes(app: Express, db: SqliteDatabase) {
  const authenticated = requireAuth(db)
  app.get('/api/projects', authenticated, (request, response) => response.json({ projects: listProjects(db, request.auth!.workspace.id) }))

  app.post('/api/projects', authenticated, (request, response) => {
    const validation = validateCreateProject(request.body)
    if (!validation.valid) return error(response, 400, 'VALIDATION_ERROR', validation.message)
    try { return response.status(201).json({ project: createProject(db, request.auth!.workspace.id, validation.value) }) }
    catch (cause) { console.error(cause); return error(response, 500, 'INTERNAL_ERROR', 'Unable to create project.') }
  })

  app.get('/api/projects/:projectId', authenticated, (request, response) => {
    const project = findProject(db, request.auth!.workspace.id, projectId(request))
    return project ? response.json({ project }) : error(response, 404, 'PROJECT_NOT_FOUND', 'Project not found.')
  })

  app.patch('/api/projects/:projectId', authenticated, (request, response) => {
    const validation = validateUpdateProject(request.body)
    if (!validation.valid) return error(response, 400, 'VALIDATION_ERROR', validation.message)
    const project = updateProject(db, request.auth!.workspace.id, projectId(request), validation.value)
    return project ? response.json({ project }) : error(response, 404, 'PROJECT_NOT_FOUND', 'Project not found.')
  })

  app.post('/api/projects/:projectId/archive', authenticated, (request, response) => {
    const project = archiveProject(db, request.auth!.workspace.id, projectId(request))
    return project ? response.json({ project }) : error(response, 404, 'PROJECT_NOT_FOUND', 'Project not found.')
  })
}
