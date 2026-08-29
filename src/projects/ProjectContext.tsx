import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { Project } from '../types'
import { ProjectsApiError, projectsApi } from '../services/api/projects'
import { useAuth } from '../auth/AuthContext'

type ProjectContextValue = { projects: Project[]; activeProject: Project | null; activeProjectId: string | null; loading: boolean; error: string; setActiveProjectId: (id: string) => void; refreshProjects: () => Promise<Project[]>; createProject: (input: { name: string; description?: string | null }) => Promise<Project> }
const ProjectContext = createContext<ProjectContextValue | undefined>(undefined)
const activeProjectStorageKey = 'aog_active_project_id'

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const { status } = useAuth(); const [projects, setProjects] = useState<Project[]>([]); const [activeProjectId, setActiveProjectIdState] = useState<string | null>(null); const [loading, setLoading] = useState(false); const [error, setError] = useState('')
  const setActiveProjectId = (id: string) => { setActiveProjectIdState(id); localStorage.setItem(activeProjectStorageKey, id) }
  const refreshProjects = async () => {
    setLoading(true); setError('')
    try {
      const result = await projectsApi.getProjects(); setProjects(result.projects)
      const storedId = localStorage.getItem(activeProjectStorageKey); const activeProjects = result.projects.filter(project => project.status === 'active'); const preferred = activeProjects.find(project => project.id === storedId) ?? activeProjects[0] ?? null
      if (preferred) { setActiveProjectIdState(preferred.id); localStorage.setItem(activeProjectStorageKey, preferred.id) } else { setActiveProjectIdState(null); localStorage.removeItem(activeProjectStorageKey) }
      return result.projects
    } catch (cause) { const message = cause instanceof ProjectsApiError ? cause.message : 'Unable to load projects.'; setError(message); return [] } finally { setLoading(false) }
  }
  useEffect(() => { if (status === 'authenticated') void refreshProjects(); else { setProjects([]); setActiveProjectIdState(null); setError('') } }, [status])
  const createProject = async (input: { name: string; description?: string | null }) => { const result = await projectsApi.createProject(input); setProjects(current => [result.project, ...current]); setActiveProjectId(result.project.id); return result.project }
  const activeProject = projects.find(project => project.id === activeProjectId) ?? null
  const value = useMemo(() => ({ projects, activeProject, activeProjectId, loading, error, setActiveProjectId, refreshProjects, createProject }), [projects, activeProject, activeProjectId, loading, error])
  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>
}

export function useProjects() { const context = useContext(ProjectContext); if (!context) throw new Error('useProjects must be used within ProjectProvider'); return context }
