import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { AuthUser, Workspace } from '../types'
import { authApi, type AuthResponse } from '../services/api/auth'

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'
type AuthContextValue = { status: AuthStatus; user: AuthUser | null; workspace: Workspace | null; signIn: (email: string, password: string) => Promise<AuthResponse>; signUp: (name: string, email: string, password: string) => Promise<AuthResponse>; signOut: () => Promise<void>; refresh: () => Promise<void> }
const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading'); const [user, setUser] = useState<AuthUser | null>(null); const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const apply = (payload: AuthResponse) => { setUser(payload.user); setWorkspace(payload.workspace); setStatus('authenticated') }
  const refresh = async () => { try { apply(await authApi.me()) } catch { setUser(null); setWorkspace(null); setStatus('unauthenticated') } }
  useEffect(() => { void refresh() }, [])
  const value = useMemo<AuthContextValue>(() => ({ status, user, workspace, refresh, signIn: async (email, password) => { const result = await authApi.login({ email, password }); apply(result); return result }, signUp: async (name, email, password) => { const result = await authApi.signup({ name, email, password }); apply(result); return result }, signOut: async () => { await authApi.logout().catch(() => undefined); setUser(null); setWorkspace(null); setStatus('unauthenticated') } }), [status, user, workspace])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() { const context = useContext(AuthContext); if (!context) throw new Error('useAuth must be used within AuthProvider'); return context }
