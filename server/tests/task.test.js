import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import { connect, closeDatabase, clearDatabase } from './setup.js';

process.env.JWT_ACCESS_SECRET = 'test_access_secret';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.NODE_ENV = 'test';

const user1 = { username: 'owner1', email: 'owner@test.com', password: 'Owner@1234' };
const user2 = { username: 'shareduser', email: 'shared@test.com', password: 'Shared@1234' };

let user1Token, user2Token, user1Id, user2Id;

const createTask = (token, data = {}) =>
  request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${token}`)
    .send({ title: 'Test Task', priority: 'medium', ...data });

beforeAll(async () => await connect());
afterAll(async () => await closeDatabase());

beforeEach(async () => {
  await clearDatabase();

  const r1 = await request(app).post('/api/auth/signup').send(user1);
  user1Token = r1.body.data.accessToken;
  user1Id = r1.body.data.user._id;

  const r2 = await request(app).post('/api/auth/signup').send(user2);
  user2Token = r2.body.data.accessToken;
  user2Id = r2.body.data.user._id;
});

describe('POST /api/tasks', () => {
  it('should create a task', async () => {
    const res = await createTask(user1Token, { title: 'My Task', tags: ['work'] });
    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('My Task');
    expect(res.body.data.owner.username).toBe('owner1');
  });

  it('should return 422 on missing title', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ priority: 'high' });
    expect(res.status).toBe(422);
  });

  it('should return 401 without auth', async () => {
    const res = await request(app).post('/api/tasks').send({ title: 'Task' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/tasks', () => {
  it('should return paginated tasks', async () => {
    await createTask(user1Token, { title: 'Task 1' });
    await createTask(user1Token, { title: 'Task 2' });

    const res = await request(app)
      .get('/api/tasks?page=1&limit=10')
      .set('Authorization', `Bearer ${user1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.tasks.length).toBe(2);
    expect(res.body.pagination.totalCount).toBe(2);
    expect(res.body.pagination.currentPage).toBe(1);
  });

  it('should filter by status', async () => {
    await createTask(user1Token, { title: 'Pending' });
    const taskRes = await createTask(user1Token, { title: 'Done Task' });
    await request(app)
      .patch(`/api/tasks/${taskRes.body.data._id}/status`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ status: 'done' });

    const res = await request(app)
      .get('/api/tasks?status=done')
      .set('Authorization', `Bearer ${user1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.tasks.every((t) => t.status === 'done')).toBe(true);
  });

  it('should search by title', async () => {
    await createTask(user1Token, { title: 'Fix the bug' });
    await createTask(user1Token, { title: 'Write docs' });

    const res = await request(app)
      .get('/api/tasks?search=bug')
      .set('Authorization', `Bearer ${user1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.tasks.length).toBe(1);
    expect(res.body.tasks[0].title).toBe('Fix the bug');
  });
});

describe('GET /api/tasks/:id', () => {
  it('should return a task', async () => {
    const t = await createTask(user1Token);
    const res = await request(app)
      .get(`/api/tasks/${t.body.data._id}`)
      .set('Authorization', `Bearer ${user1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.data._id).toBe(t.body.data._id);
  });

  it('should return 404 for unknown ID', async () => {
    const res = await request(app)
      .get('/api/tasks/507f1f77bcf86cd799439011')
      .set('Authorization', `Bearer ${user1Token}`);

    expect(res.status).toBe(404);
  });

  it('should return 403 for another user\'s task', async () => {
    const t = await createTask(user1Token);
    const res = await request(app)
      .get(`/api/tasks/${t.body.data._id}`)
      .set('Authorization', `Bearer ${user2Token}`);

    expect(res.status).toBe(403);
  });
});

describe('PATCH /api/tasks/:id', () => {
  it('should update task fields', async () => {
    const t = await createTask(user1Token, { title: 'Old title' });
    const res = await request(app)
      .patch(`/api/tasks/${t.body.data._id}`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ title: 'New title' });

    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('New title');
  });

  it('should return 403 for non-owner update', async () => {
    const t = await createTask(user1Token);
    const res = await request(app)
      .patch(`/api/tasks/${t.body.data._id}`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ title: 'Hack' });

    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/tasks/:id', () => {
  it('should delete a task', async () => {
    const t = await createTask(user1Token);
    const res = await request(app)
      .delete(`/api/tasks/${t.body.data._id}`)
      .set('Authorization', `Bearer ${user1Token}`);

    expect(res.status).toBe(200);
  });

  it('should return 403 for non-owner delete', async () => {
    const t = await createTask(user1Token);
    const res = await request(app)
      .delete(`/api/tasks/${t.body.data._id}`)
      .set('Authorization', `Bearer ${user2Token}`);

    expect(res.status).toBe(403);
  });
});

describe('PATCH /api/tasks/:id/status', () => {
  it('should allow pending -> in_progress -> done transition', async () => {
    const t = await createTask(user1Token);
    const id = t.body.data._id;

    let res = await request(app)
      .patch(`/api/tasks/${id}/status`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ status: 'in_progress' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('in_progress');

    res = await request(app)
      .patch(`/api/tasks/${id}/status`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ status: 'done' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('done');
  });

  it('should reject done -> pending transition with 400', async () => {
    const t = await createTask(user1Token);
    const id = t.body.data._id;

    await request(app)
      .patch(`/api/tasks/${id}/status`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ status: 'done' });

    const res = await request(app)
      .patch(`/api/tasks/${id}/status`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ status: 'pending' });

    expect(res.status).toBe(400);
  });
});

describe('Bulk operations', () => {
  it('should bulk create tasks', async () => {
    const res = await request(app)
      .post('/api/tasks/bulk/create')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        tasks: [
          { title: 'Bulk 1' },
          { title: 'Bulk 2' },
          { title: 'Bulk 3' },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.count).toBe(3);
  });

  it('should bulk delete tasks', async () => {
    const t1 = await createTask(user1Token, { title: 'T1' });
    const t2 = await createTask(user1Token, { title: 'T2' });

    const res = await request(app)
      .delete('/api/tasks/bulk/delete')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ ids: [t1.body.data._id, t2.body.data._id] });

    expect(res.status).toBe(200);
    expect(res.body.deleted).toBe(2);
  });

  it('should bulk update status and reject done revert', async () => {
    const t1 = await createTask(user1Token);
    await request(app)
      .patch(`/api/tasks/${t1.body.data._id}/status`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ status: 'done' });

    const res = await request(app)
      .patch('/api/tasks/bulk/status')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ ids: [t1.body.data._id], status: 'pending' });

    expect(res.status).toBe(400);
  });
});

describe('Task sharing', () => {
  it('should share a task with another user', async () => {
    const t = await createTask(user1Token);

    const shareRes = await request(app)
      .post('/api/tasks/share')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ taskIds: [t.body.data._id], userIds: [user2Id] });

    expect(shareRes.status).toBe(200);

    const sharedRes = await request(app)
      .get('/api/tasks?shared=true')
      .set('Authorization', `Bearer ${user2Token}`);

    expect(sharedRes.body.tasks.length).toBe(1);
  });

  it('should allow shared user to mark task done', async () => {
    const t = await createTask(user1Token);
    await request(app)
      .post('/api/tasks/share')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ taskIds: [t.body.data._id], userIds: [user2Id] });

    const res = await request(app)
      .patch(`/api/tasks/${t.body.data._id}/status`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ status: 'done' });

    expect(res.status).toBe(200);
  });

  it('should revoke share', async () => {
    const t = await createTask(user1Token);
    await request(app)
      .post('/api/tasks/share')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ taskIds: [t.body.data._id], userIds: [user2Id] });

    const revokeRes = await request(app)
      .delete(`/api/tasks/${t.body.data._id}/share/${user2Id}`)
      .set('Authorization', `Bearer ${user1Token}`);

    expect(revokeRes.status).toBe(200);

    const checkRes = await request(app)
      .get('/api/tasks?shared=true')
      .set('Authorization', `Bearer ${user2Token}`);

    expect(checkRes.body.tasks.length).toBe(0);
  });
});
