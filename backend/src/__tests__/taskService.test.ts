import { Prisma } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const { taskMock } = vi.hoisted(() => ({ taskMock: {
  findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(),
} }));
const mocks = vi.hoisted(() => ({
  portfolio: { findMany: vi.fn(), create: vi.fn() },
  project: { findMany: vi.fn(), create: vi.fn() },
}));
vi.mock('../lib/prisma', () => ({ prisma: { task: taskMock, portfolio: mocks.portfolio, project: mocks.project } }));

import { app } from '../index';
import * as taskService from '../services/taskService';

// Tests exercise the service and real HTTP route against a mocked Prisma client.
const missing = () => new Prisma.PrismaClientKnownRequestError('record missing', { code: 'P2025', clientVersion: '5.15.0' });

describe('task validation and persistence boundary', () => {
  let server: ReturnType<typeof app.listen>;
  let baseUrl: string;
  beforeAll(async () => {
    server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
      const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('test server did not bind');
    baseUrl = `http://127.0.0.1:${address.port}`;
  });
  afterAll(async () => {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  });
  beforeEach(() => { vi.resetAllMocks(); });

  it('rejects raw PATCH fields and malformed JSON before any write', async () => {
    await expect(taskService.updateTask('task-1', { title: 'Ship', createdAt: '2000-01-01T00:00:00.000Z' }))
      .rejects.toMatchObject({ issues: [{ code: 'unrecognized_keys' }] });
    const response = await fetch(`${baseUrl}/api/tasks/task-1`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Ship', project: { connect: { id: 'other' } } }) });
    expect(response.status).toBe(400);
    const malformed = await fetch(`${baseUrl}/api/tasks`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' });
    expect(malformed.status).toBe(400);
    await expect(malformed.json()).resolves.toEqual({ error: 'Invalid JSON body' });
    expect(taskMock.update).not.toHaveBeenCalled();
    expect(taskMock.create).not.toHaveBeenCalled();
  });

  it('rejects unknown and nested write fields before create mutation', async () => {
    await expect(taskService.createTask({ title: 'Launch plan', projectId: 'project-1', relation: { connect: { id: 'other' } } }))
      .rejects.toMatchObject({ issues: [{ code: 'unrecognized_keys' }] });
    expect(taskMock.create).not.toHaveBeenCalled();
  });

  it('rejects blank titles, required nulls, unsupported status, and malformed dates', async () => {
    for (const body of [
      { title: '   ', projectId: 'project-1' },
      { title: 'Launch plan', projectId: null },
      { title: 'Launch plan', projectId: 'project-1', status: 'PAUSED' },
      { title: 'Launch plan', projectId: 'project-1', dueDate: 'tomorrow' },
    ]) {
      await expect(taskService.createTask(body)).rejects.toMatchObject({ name: 'ZodError' });
    }
    expect(taskMock.create).not.toHaveBeenCalled();
  });

  it('normalizes create title/date/status and preserves nullable inputs', async () => {
    taskMock.create.mockResolvedValue({ id: 'task-1' });
    await taskService.createTask({ title: '  Ship report  ', description: null, projectId: 'project-1', assigneeId: null, status: 'IN_PROGRESS', dueDate: '2026-09-20T15:30:00.000Z' });
    expect(taskMock.create).toHaveBeenCalledWith({ data: { title: 'Ship report', description: null, projectId: 'project-1', assigneeId: null, status: 'IN_PROGRESS', dueDate: new Date('2026-09-20T15:30:00.000Z') } });
  });

  it('updates only supplied fields and accepts supported status/null clears', async () => {
    taskMock.update.mockResolvedValue({ id: 'task-1' });
    await taskService.updateTask('task-1', { title: '  Done  ', status: 'DONE' });
    expect(taskMock.update).toHaveBeenLastCalledWith({ where: { id: 'task-1' }, data: { title: 'Done', status: 'DONE' } });
    await taskService.updateTask('task-1', { description: null, dueDate: null, assigneeId: null });
    expect(taskMock.update).toHaveBeenLastCalledWith({ where: { id: 'task-1' }, data: { description: null, dueDate: null, assigneeId: null } });
    await expect(taskService.updateTask('task-1', {})).rejects.toMatchObject({ name: 'ZodError' });
  });

  it('maps only Prisma missing records to null/false and propagates outages', async () => {
    taskMock.update.mockRejectedValueOnce(missing());
    await expect(taskService.updateTask('missing', { title: 'Present' })).resolves.toBeNull();
    taskMock.update.mockRejectedValueOnce(new Error('database offline: secret host'));
    await expect(taskService.updateTask('task-1', { title: 'Present' })).rejects.toThrow('database offline: secret host');
    taskMock.delete.mockRejectedValueOnce(missing());
    await expect(taskService.deleteTask('missing')).resolves.toBe(false);
    taskMock.delete.mockRejectedValueOnce(new Error('database offline'));
    await expect(taskService.deleteTask('task-1')).rejects.toThrow('database offline');
  });

  it('uses parsed bodies on real routes and forwards async outage as sanitized 500', async () => {
    const invalid = await fetch(`${baseUrl}/api/tasks`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Task', projectId: 'project-1', relation: { connect: { id: 'x' } } }) });
    expect(invalid.status).toBe(400);
    expect(taskMock.create).not.toHaveBeenCalled();
    taskMock.update.mockResolvedValue({ id: 'task-1', title: 'Ready', status: 'DONE' });
    const valid = await fetch(`${baseUrl}/api/tasks/task-1`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: '  Ready  ', status: 'DONE' }) });
    expect(valid.status).toBe(200);
    expect(taskMock.update).toHaveBeenCalledWith({ where: { id: 'task-1' }, data: { title: 'Ready', status: 'DONE' } });
    taskMock.findMany.mockRejectedValue(new Error('database offline: private details'));
    const outage = await fetch(`${baseUrl}/api/tasks`);
    expect(outage.status).toBe(500);
    await expect(outage.json()).resolves.toEqual({ error: { message: 'Internal Server Error' } });

    taskMock.update.mockRejectedValueOnce(missing());
    const missingUpdate = await fetch(`${baseUrl}/api/tasks/missing`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Present' }) });
    expect(missingUpdate.status).toBe(404);
    taskMock.delete.mockRejectedValueOnce(missing());
    const missingDelete = await fetch(`${baseUrl}/api/tasks/missing`, { method: 'DELETE' });
    expect(missingDelete.status).toBe(404);
  });

  it('keeps portfolio async errors on the global path and exercises project setup routes', async () => {
    mocks.portfolio.findMany.mockResolvedValue([]);
    const portfolios = await fetch(`${baseUrl}/api/portfolios`);
    expect(portfolios.status).toBe(200);
    const invalidPortfolio = await fetch(`${baseUrl}/api/portfolios`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Portfolio' }) });
    expect(invalidPortfolio.status).toBe(400);
    expect(mocks.portfolio.create).not.toHaveBeenCalled();
    mocks.portfolio.findMany.mockRejectedValue(new Error('portfolio database outage'));
    const portfolioOutage = await fetch(`${baseUrl}/api/portfolios`);
    expect(portfolioOutage.status).toBe(500);
    await expect(portfolioOutage.json()).resolves.toEqual({ error: { message: 'Internal Server Error' } });

    mocks.project.findMany.mockResolvedValue([{ id: 'project-1' }]);
    const projects = await fetch(`${baseUrl}/api/projects?portfolioId=portfolio-1`);
    expect(projects.status).toBe(200);
    expect(mocks.project.findMany).toHaveBeenCalledWith({ where: { portfolioId: 'portfolio-1' }, orderBy: { createdAt: 'desc' } });
    const invalidProject = await fetch(`${baseUrl}/api/projects`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Project' }) });
    expect(invalidProject.status).toBe(400);
    expect(mocks.project.create).not.toHaveBeenCalled();
  });
});
