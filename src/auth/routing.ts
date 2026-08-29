export function isProtectedPath(path: string) {
  return path === '/app' || path.startsWith('/app/')
}

export function isAuthPath(path: string) {
  return path === '/login' || path === '/signup'
}

export function loginRedirectFor(path: string) {
  return `/login?next=${encodeURIComponent(path)}`
}

export function authenticatedRedirectFor(path: string) {
  return path === '/signup' ? '/app/onboarding' : '/app/dashboard'
}
