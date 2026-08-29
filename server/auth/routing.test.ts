import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { authenticatedRedirectFor, isAuthPath, isProtectedPath, loginRedirectFor } from '../../src/auth/routing'

describe('frontend authentication route rules', () => {
  it('protects application routes and preserves the requested path', () => {
    assert.equal(isProtectedPath('/app/dashboard'), true)
    assert.equal(isProtectedPath('/app/onboarding'), true)
    assert.equal(isProtectedPath('/'), false)
    assert.equal(loginRedirectFor('/app/requests'), '/login?next=%2Fapp%2Frequests')
  })

  it('recognizes public auth routes and redirects authenticated users into the app', () => {
    assert.equal(isAuthPath('/login'), true)
    assert.equal(isAuthPath('/signup'), true)
    assert.equal(isAuthPath('/app'), false)
    assert.equal(authenticatedRedirectFor('/login'), '/app/dashboard')
    assert.equal(authenticatedRedirectFor('/signup'), '/app/onboarding')
  })
})
