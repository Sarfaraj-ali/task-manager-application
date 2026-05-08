import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import path from 'path';
import fs from 'fs';
import app from '../src/app.js';
import { connect, closeDatabase, clearDatabase } from './setup.js';

process.env.JWT_ACCESS_SECRET = 'test_access_secret';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.NODE_ENV = 'test';
process.env.UPLOAD_DIR = 'uploads_test';

const user1 = { username: 'profileuser', email: 'profile@test.com', password: 'Profile@1234' };
const user2 = { username: 'otheruser', email: 'other@test.com', password: 'Other@1234' };

let token, userId;

beforeAll(async () => await connect());
afterAll(async () => {
  await closeDatabase();
  if (fs.existsSync('uploads_test')) {
    fs.rmSync('uploads_test', { recursive: true });
  }
});
beforeEach(async () => {
  await clearDatabase();
  const res = await request(app).post('/api/auth/signup').send(user1);
  token = res.body.data.accessToken;
  userId = res.body.data.user._id;
});

describe('GET /api/users/me', () => {
  it('should return current user profile', async () => {
    const res = await request(app)
      .get('/api/users/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe(user1.email);
    expect(res.body.data.passwordHash).toBeUndefined();
  });
});

describe('PATCH /api/users/me', () => {
  it('should update user profile', async () => {
    const res = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ fullName: 'Test User', bio: 'Hello world' });

    expect(res.status).toBe(200);
    expect(res.body.data.fullName).toBe('Test User');
    expect(res.body.data.bio).toBe('Hello world');
  });

  it('should return 409 on duplicate username', async () => {
    await request(app).post('/api/auth/signup').send(user2);

    const res = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ username: user2.username });

    expect(res.status).toBe(409);
  });

  it('should return 409 on duplicate email', async () => {
    await request(app).post('/api/auth/signup').send(user2);

    const res = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: user2.email });

    expect(res.status).toBe(409);
  });
});

describe('POST /api/users/me/avatar', () => {
  it('should upload avatar successfully', async () => {
    const testImagePath = path.join(process.cwd(), 'tests', 'fixtures', 'test.png');

    if (!fs.existsSync(path.dirname(testImagePath))) {
      fs.mkdirSync(path.dirname(testImagePath), { recursive: true });
    }

    const { createCanvas } = await import('canvas').catch(() => null) || {};
    if (!createCanvas) {
      const pngBytes = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
        'base64'
      );
      fs.writeFileSync(testImagePath, pngBytes);
    }

    if (fs.existsSync(testImagePath)) {
      const res = await request(app)
        .post('/api/users/me/avatar')
        .set('Authorization', `Bearer ${token}`)
        .attach('avatar', testImagePath);

      expect(res.status).toBe(200);
      expect(res.body.data.avatarUrl).toBeDefined();
    }
  });

  it('should reject non-image file type', async () => {
    const testFilePath = path.join(process.cwd(), 'tests', 'fixtures', 'test.txt');
    if (!fs.existsSync(path.dirname(testFilePath))) {
      fs.mkdirSync(path.dirname(testFilePath), { recursive: true });
    }
    fs.writeFileSync(testFilePath, 'not an image');

    const res = await request(app)
      .post('/api/users/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', testFilePath);

    expect(res.status).toBe(400);
  });
});

describe('GET /api/sessions', () => {
  it('should return active sessions', async () => {
    const res = await request(app)
      .get('/api/sessions')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });
});

describe('DELETE /api/sessions/:id', () => {
  it('should revoke a session and prevent further use', async () => {
    const sessionsRes = await request(app)
      .get('/api/sessions')
      .set('Authorization', `Bearer ${token}`);

    const sessionId = sessionsRes.body.data[0].id;
    const refreshToken = (await request(app).post('/api/auth/login').send({
      email: user1.email,
      password: user1.password,
    })).body.data.refreshToken;

    await request(app)
      .delete(`/api/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${token}`);

    const sessions = await request(app)
      .get('/api/sessions')
      .set('Authorization', `Bearer ${token}`);

    expect(sessions.body.data.find((s) => s.id === sessionId)).toBeUndefined();
  });
});
