/**
 * 智镜 3D 前端 API 客户端与类型定义
 */
import type { ProjectData } from '../planner/types/project'

export interface UserProfile {
  id: string
  email: string
  nickname: string
  bio: string
  created_at: string
  updated_at: string
}

export interface PlatformStats {
  templateCount: number
  projectCount: number
  shotCount: number
  userCount: number
}

export interface TemplateItem {
  id: string
  slug: string
  name: string
  category: string
  sceneTemplate: string
  description: string
  highlights: string[]
  useCount: number
  cameraCount: number
  actorCount: number
  duration: number
}

export interface ProjectShotSummary {
  id: string
  camUid: string
  name: string
  focalMm: number
  fstop: number
  movementType: string
}

export interface ProjectSummary {
  id: string
  templateId?: string | null
  title: string
  description: string
  sceneTemplate: string
  cameraCount: number
  actorCount: number
  duration: number
  thumbnail: string
  createdAt: string
  updatedAt: string
  shots?: ProjectShotSummary[]
}

export interface ProjectDetail extends ProjectSummary {
  projectData: ProjectData
}

export interface ExportRecordItem {
  id: string
  projectId: string
  projectTitle: string
  exportType: 'json' | 'prompt' | 'png'
  fileName: string
  cameraCount: number
  actorCount: number
  payloadPreview: string
  createdAt: string
}

const TOKEN_STORAGE_KEY = 'zhijing3d_auth_token'

export function getStoredToken(): string {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || ''
}

export function setStoredToken(token: string): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `请求失败 (${res.status})`)
  }
  return data as T
}

export const api = {
  getStats() {
    return request<PlatformStats>('/stats')
  },

  register(body: { email: string; password: string; nickname: string }) {
    return request<{ token: string; user: UserProfile }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  login(body: { email: string; password: string }) {
    return request<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  getMe() {
    return request<{ user: UserProfile; stats: { projectCount: number; exportCount: number } }>('/auth/me')
  },

  updateProfile(body: { nickname: string; bio: string }) {
    return request<{ user: UserProfile }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(body),
    })
  },

  listTemplates(params?: { category?: string; q?: string }) {
    const sp = new URLSearchParams()
    if (params?.category && params.category !== 'all') sp.set('category', params.category)
    if (params?.q) sp.set('q', params.q)
    const qs = sp.toString()
    return request<{ templates: TemplateItem[] }>(`/templates${qs ? `?${qs}` : ''}`)
  },

  useTemplate(templateId: string, title?: string) {
    return request<{ project: ProjectDetail }>(`/templates/${encodeURIComponent(templateId)}/use`, {
      method: 'POST',
      body: JSON.stringify({ title }),
    })
  },

  listProjects(params?: { q?: string; scene?: string; sort?: string }) {
    const sp = new URLSearchParams()
    if (params?.q) sp.set('q', params.q)
    if (params?.scene && params.scene !== 'all') sp.set('scene', params.scene)
    if (params?.sort) sp.set('sort', params.sort)
    const qs = sp.toString()
    return request<{ projects: ProjectSummary[] }>(`/projects${qs ? `?${qs}` : ''}`)
  },

  createProject(body: { title: string; description?: string; sceneTemplate?: string }) {
    return request<{ project: ProjectDetail }>('/projects', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  getProject(id: string) {
    return request<{ project: ProjectDetail }>(`/projects/${encodeURIComponent(id)}`)
  },

  updateProject(
    id: string,
    body: {
      title?: string
      description?: string
      thumbnail?: string
      projectData?: ProjectData
    }
  ) {
    return request<{ project: ProjectDetail }>(`/projects/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    })
  },

  duplicateProject(id: string) {
    return request<{ project: ProjectSummary }>(`/projects/${encodeURIComponent(id)}/duplicate`, {
      method: 'POST',
    })
  },

  deleteProject(id: string) {
    return request<{ deleted: boolean; id: string }>(`/projects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
  },

  listExports() {
    return request<{ records: ExportRecordItem[] }>('/exports')
  },

  createExport(body: {
    projectId: string
    exportType: 'json' | 'prompt' | 'png'
    fileName: string
    payloadPreview?: string
  }) {
    return request<{ record: ExportRecordItem }>('/exports', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  deleteExport(id: string) {
    return request<{ deleted: boolean; id: string }>(`/exports/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
  },
}
