import 'dotenv/config';
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';

// Integration tests: need a configured Neon DB with migrations applied + seed run.
describe.skipIf(!process.env.DATABASE_URL || !process.env.JWT_SECRET)('auth & RBAC', () => {
  const email = `t${Date.now()}@test.in`;
  const reg = { name: 'Test User', email, phone: '9876543210', password: 'secret1' };
  it('registers a patient', async () => { expect((await request(app).post('/api/v1/auth/register').send(reg)).status).toBe(201); });
  it('rejects duplicate email', async () => { expect((await request(app).post('/api/v1/auth/register').send(reg)).status).toBe(409); });
  it('rejects wrong password', async () => { expect((await request(app).post('/api/v1/auth/login').send({ email, password: 'nope' })).status).toBe(401); });
  it('401 without token', async () => { expect((await request(app).get('/api/v1/orders')).status).toBe(401); });
  it('403 for wrong role', async () => {
    const { body } = await request(app).post('/api/v1/auth/login').send({ email, password: 'secret1' });
    const res = await request(app).patch('/api/v1/orders/00000000-0000-0000-0000-000000000000/fulfil').set('Authorization', `Bearer ${body.data.token}`);
    expect(res.status).toBe(403);
  });
});
