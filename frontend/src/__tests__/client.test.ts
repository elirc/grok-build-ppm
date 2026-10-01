import { afterEach, describe, expect, it, vi } from 'vitest';
import { authApi, portfolioApi, taskApi } from '../api/client';

afterEach(() => { vi.unstubAllGlobals(); });

describe('API response and request contracts', () => {
  it('accepts a successful empty DELETE response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(taskApi.delete('task-1')).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/tasks/task-1'), expect.objectContaining({ method: 'DELETE' }));
  });

  it('keeps the auth user/token response and sends the required organization', async () => {
    const result = { user: { id: 'user-1', email: 'learner@example.test', name: 'Learner' }, token: 'synthetic-token' };
    const fetchMock = vi.fn().mockImplementation(async () => Response.json(result));
    vi.stubGlobal('fetch', fetchMock);
    const input = { email: 'learner@example.test', password: 'synthetic-password', name: 'Learner', organizationId: 'org-1' };
    await expect(authApi.register(input)).resolves.toEqual(result);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual(input);
    await expect(authApi.login({ email: input.email, password: input.password })).resolves.toEqual(result);
  });

  it('unwraps CRUD data and preserves portfolio organization input', async () => {
    const input = { name: 'Learning', organizationId: 'org-1' };
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ data: { id: 'portfolio-1', ...input } }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(portfolioApi.create(input)).resolves.toEqual({ id: 'portfolio-1', ...input });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual(input);
  });

  it('extracts both server error shapes and handles a non-JSON outage', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ error: 'Task not found' }, { status: 404 }))
      .mockResolvedValueOnce(Response.json({ error: { message: 'Internal Server Error' } }, { status: 500 }))
      .mockResolvedValueOnce(new Response('proxy unavailable', { status: 502 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(taskApi.get('missing')).rejects.toThrow('Task not found');
    await expect(taskApi.list()).rejects.toThrow('Internal Server Error');
    await expect(taskApi.list()).rejects.toThrow('Request failed with status 502');
  });
});
