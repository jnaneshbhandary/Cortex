export type CreateProjectInput = { name: string; description?: string | null }
export type UpdateProjectInput = { name?: string; description?: string | null }

function cleanString(value: unknown) { return typeof value === 'string' ? value.trim() : '' }

export function validateCreateProject(input: unknown): { valid: true; value: CreateProjectInput } | { valid: false; message: string } {
  if (!input || typeof input !== 'object') return { valid: false, message: 'Request body is required.' }
  const body = input as Record<string, unknown>
  const name = cleanString(body.name)
  const description = body.description == null ? null : cleanString(body.description)
  if (!name || name.length > 80) return { valid: false, message: 'Project name is required and must be 80 characters or fewer.' }
  if (description !== null && description.length > 500) return { valid: false, message: 'Project description must be 500 characters or fewer.' }
  return { valid: true, value: { name, description } }
}

export function validateUpdateProject(input: unknown): { valid: true; value: UpdateProjectInput } | { valid: false; message: string } {
  if (!input || typeof input !== 'object') return { valid: false, message: 'Request body is required.' }
  const body = input as Record<string, unknown>
  const value: UpdateProjectInput = {}
  if (Object.prototype.hasOwnProperty.call(body, 'name')) {
    const name = cleanString(body.name)
    if (!name || name.length > 80) return { valid: false, message: 'Project name must be between 1 and 80 characters.' }
    value.name = name
  }
  if (Object.prototype.hasOwnProperty.call(body, 'description')) {
    if (body.description !== null && typeof body.description !== 'string') return { valid: false, message: 'Project description must be text or null.' }
    const description = body.description === null ? null : cleanString(body.description)
    if (description !== null && description.length > 500) return { valid: false, message: 'Project description must be 500 characters or fewer.' }
    value.description = description
  }
  if (Object.keys(value).length === 0) return { valid: false, message: 'Provide a project name or description to update.' }
  return { valid: true, value }
}
