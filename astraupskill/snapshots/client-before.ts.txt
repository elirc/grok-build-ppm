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
// All functions return the `data` property from our standard response shape.
// =============================================================================

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || `Request failed with status ${res.status}`);
  }

  const json = await res.json();
  return json.data as T;
}

// =============================================================================
// AUTH
// =============================================================================
export const authApi = {
  register: (data: { email: string; password: string; name: string }) =>
    request<{ token: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  login: (data: { email: string; password: string }) =>
    request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// =============================================================================
// PORTFOLIOS
// =============================================================================
export const portfolioApi = {
  list: () => request<any[]>('/portfolios'),
  create: (data: { name: string; description?: string }) =>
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
  list: () => request<any[]>('/tasks'),
  get: (id: string) => request<any>(`/tasks/${id}`),
  create: (data: any) => request<any>('/tasks', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: any) => request<any>(`/tasks/${id}`, { 
    method: 'PATCH', 
    body: JSON.stringify(data) 
  }),
  delete: (id: string) => request(`/tasks/${id}`, { method: 'DELETE' }),
};
