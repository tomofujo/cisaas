import type {
  Assessment,
  SafeguardAssessment,
  Document,
  Project,
  Task,
  Organisation,
  User,
  Notification,
  ChatSession,
  ChatMessage,
  ComplianceTrend,
  GapAnalysis,
} from '@/types'

const API_BASE = import.meta.env.VITE_API_URL ?? '/api'

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: unknown
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

function getAuthToken(): string | null {
  return localStorage.getItem('cisforge_token')
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken()

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    let data: unknown
    try {
      data = await response.json()
    } catch {
      data = null
    }
    throw new ApiError(
      response.status,
      `API Error ${response.status}: ${response.statusText}`,
      data
    )
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

// ============================================================
// Auth
// ============================================================

export const authApi = {
  register: (data: { email: string; password: string; name: string; organisationName: string }) =>
    request<{ token: string; user: User; organisation: Organisation }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () => request<void>('/auth/logout', { method: 'POST' }),

  me: () => request<User>('/auth/me'),

  refreshToken: () => request<{ token: string }>('/auth/refresh', { method: 'POST' }),
}

// ============================================================
// Organisation
// ============================================================

export const orgApi = {
  get: (id: string) => request<Organisation>(`/organisations/${id}`),

  update: (id: string, data: Partial<Organisation>) =>
    request<Organisation>(`/organisations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  create: (data: Partial<Organisation>) =>
    request<Organisation>('/organisations', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getMembers: (id: string) => request<User[]>(`/organisations/${id}/members`),
}

// ============================================================
// Assessments
// ============================================================

export const assessmentApi = {
  list: (orgId: string) => request<Assessment[]>(`/organisations/${orgId}/assessments`),

  get: (id: string) => request<Assessment>(`/assessments/${id}`),

  create: (orgId: string, data: Partial<Assessment>) =>
    request<Assessment>(`/organisations/${orgId}/assessments`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<Assessment>) =>
    request<Assessment>(`/assessments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (id: string) => request<void>(`/assessments/${id}`, { method: 'DELETE' }),

  updateSafeguard: (assessmentId: string, safeguardId: string, data: Partial<SafeguardAssessment>) =>
    request<SafeguardAssessment>(
      `/assessments/${assessmentId}/safeguards/${safeguardId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      }
    ),

  uploadEvidence: (assessmentId: string, safeguardId: string, formData: FormData) =>
    request<Evidence>(`/assessments/${assessmentId}/safeguards/${safeguardId}/evidence`, {
      method: 'POST',
      body: formData,
      headers: {}, // Let browser set content-type with boundary
    }),

  getGapAnalysis: (id: string) => request<GapAnalysis[]>(`/assessments/${id}/gaps`),

  getTrends: (orgId: string) => request<ComplianceTrend[]>(`/organisations/${orgId}/trends`),
}

// ============================================================
// Documents
// ============================================================

export const documentApi = {
  list: (orgId: string) => request<Document[]>(`/organisations/${orgId}/documents`),

  get: (id: string) => request<Document>(`/documents/${id}`),

  create: (orgId: string, data: Partial<Document>) =>
    request<Document>(`/organisations/${orgId}/documents`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<Document>) =>
    request<Document>(`/documents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (id: string) => request<void>(`/documents/${id}`, { method: 'DELETE' }),

  approve: (id: string) =>
    request<Document>(`/documents/${id}/approve`, { method: 'POST' }),

  publish: (id: string) =>
    request<Document>(`/documents/${id}/publish`, { method: 'POST' }),
}

// ============================================================
// Projects
// ============================================================

export const projectApi = {
  list: (orgId: string) => request<Project[]>(`/organisations/${orgId}/projects`),

  get: (id: string) => request<Project>(`/projects/${id}`),

  create: (orgId: string, data: Partial<Project>) =>
    request<Project>(`/organisations/${orgId}/projects`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<Project>) =>
    request<Project>(`/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (id: string) => request<void>(`/projects/${id}`, { method: 'DELETE' }),

  createTask: (projectId: string, data: Partial<Task>) =>
    request<Task>(`/projects/${projectId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateTask: (projectId: string, taskId: string, data: Partial<Task>) =>
    request<Task>(`/projects/${projectId}/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteTask: (projectId: string, taskId: string) =>
    request<void>(`/projects/${projectId}/tasks/${taskId}`, { method: 'DELETE' }),

  reorderTasks: (projectId: string, taskIds: string[]) =>
    request<void>(`/projects/${projectId}/tasks/reorder`, {
      method: 'POST',
      body: JSON.stringify({ taskIds }),
    }),
}

// ============================================================
// Notifications
// ============================================================

export const notificationApi = {
  list: () => request<Notification[]>('/notifications'),

  markRead: (id: string) =>
    request<Notification>(`/notifications/${id}/read`, { method: 'POST' }),

  markAllRead: () => request<void>('/notifications/read-all', { method: 'POST' }),
}

// ============================================================
// AI / Chat
// ============================================================

export const aiApi = {
  listSessions: () => request<ChatSession[]>('/ai/sessions'),

  getSession: (id: string) => request<ChatSession>(`/ai/sessions/${id}`),

  createSession: (title?: string) =>
    request<ChatSession>('/ai/sessions', {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),

  sendMessage: (sessionId: string, content: string) =>
    request<ChatMessage>(`/ai/sessions/${sessionId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),

  getRecommendation: (safeguardId: string, context: string) =>
    request<{ recommendation: string; references: string[] }>('/ai/recommend', {
      method: 'POST',
      body: JSON.stringify({ safeguardId, context }),
    }),
}

// Re-export for convenience
export { ApiError }
export type { Evidence }
