export type ValidationResult = { valid: true; value: { name: string; email: string; password: string } } | { valid: false; message: string }

export function normalizeEmail(email: string) { return email.trim().toLowerCase() }

export function validateCredentials(input: unknown, includeName: boolean): ValidationResult {
  if (!input || typeof input !== 'object') return { valid: false, message: 'Request body is required.' }
  const body = input as Record<string, unknown>
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body.email === 'string' ? normalizeEmail(body.email) : ''
  const password = typeof body.password === 'string' ? body.password : ''
  if (includeName && (!name || name.length > 80)) return { valid: false, message: 'Name is required and must be 80 characters or fewer.' }
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) return { valid: false, message: 'Enter a valid email address.' }
  if (password.length < 10 || password.length > 200) return { valid: false, message: 'Password must be between 10 and 200 characters.' }
  return { valid: true, value: { name, email, password } }
}
