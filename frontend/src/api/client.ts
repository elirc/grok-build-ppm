// =============================================================================
// API CLIENT LAYER
// =============================================================================
//
// This module centralizes all communication with the backend API.
//
// Why a dedicated API layer? (Mid-level best practice)
// - Keeps HTTP concerns out of components and hooks
// - Easy to add auth headers, logging, retries, or switch to GraphQL later
// - Makes frontend testing much easier (mock this module)
// - Consistent error handling
//
// Current implementation uses native fetch for simplicity and zero dependencies.
// In larger codebases you might use Axios or a generated client from OpenAPI.
//
// CRUD responses use a data envelope; authentication returns user/token directly.
// =============================================================================

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE' | 'BLOCKED';
  dueDate?: string | null;
}

async function request<T>(endpoint: string, options: RequestInit = {}, envelope = true): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...Object.fromEntries(new Headers(options.headers).entries()),
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    const message = typeof error.error === 'string' ? error.error : error.error?.message;
    throw new Error(typeof message === 'string' ? message : `Request failed with status ${res.status}`);
  }

  if (res.status === 204) return undefined as T;
  const json = await res.json();
  return (envelope ? json.data : json) as T;
}

// =============================================================================
// AUTH
// =============================================================================
export const authApi = {
  register: (data: { email: string; password: string; name: string; organizationId: string }) =>
    request<{ token: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }, false),

  login: (data: { email: string; password: string }) =>
    request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }, false),
};

// =============================================================================
// PORTFOLIOS
// =============================================================================
export const portfolioApi = {
  list: () => request<any[]>('/portfolios'),
  create: (data: { name: string; description?: string; organizationId: string }) =>
    request<any>('/portfolios', { method: 'POST', body: JSON.stringify(data) }),
};

// =============================================================================
// PROJECTS
// =============================================================================
export const projectApi = {
  list: (portfolioId?: string) => {
    const query = portfolioId ? `?portfolioId=${portfolioId}` : '';
    return request<any[]>(`/projects${query}`);
  },
  create: (data: { name: string; description?: string; portfolioId: string }) =>
    request<any>('/projects', { method: 'POST', body: JSON.stringify(data) }),
};

// =============================================================================
// TASKS
// =============================================================================
export const taskApi = {
  list: () => request<Task[]>('/tasks'),
  get: (id: string) => request<Task>(`/tasks/${id}`),
  create: (data: unknown) => request<Task>('/tasks', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: unknown) => request<Task>(`/tasks/${id}`, {
    method: 'PATCH', 
    body: JSON.stringify(data) 
  }),
  delete: (id: string) => request<void>(`/tasks/${id}`, { method: 'DELETE' }),
};
