import 'dotenv/config';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/db.js';

const live = !!(process.env.DATABASE_URL && process.env.JWT_SECRET);
const api = (m, url, tok, body) => { const q = request(app)[m]('/api/v1' + url); if (tok) q.set('Authorization', `Bearer ${tok}`); return body ? q.send(body) : q; };
const login = async (email, password) => (await api('post', '/auth/login', null, { email, password })).body.data.token;
const nextDow = (dow, min = 2) => { const d = new Date(Date.now() + min * 864e5); while (d.getUTCDay() !== dow) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };

describe.skipIf(!live)('reschedule, reviews, profile, labs, dashboards', () => {
  let p1, p2, admin, doc; const made = []; const email = `r${Date.now()}@test.in`; let newTok;
  beforeAll(async () => {
    p1 = await login('priya@medicare.in', 'patient123'); p2 = await login('arjun@medicare.in', 'patient123'); admin = await login('admin@medicare.in', 'admin123');
    doc = (await prisma.doctor.findFirst({ where: { user: { email: 'dr.rao@medicare.in' } } })).id;
    newTok = (await api('post', '/auth/register', null, { name: 'Rev Tester', email, phone: '9876543211', password: 'secret1' })).body.data.token;
  });
  afterAll(async () => {
    await prisma.appointment.deleteMany({ where: { id: { in: made } } });
    await prisma.labBooking.deleteMany({ where: { patient: { user: { email } } } });
    await prisma.patient.deleteMany({ where: { user: { email } } }); await prisma.user.deleteMany({ where: { email } });
  });

  it('reschedule: taken slot 409, free slot 200', async () => {
    const date = nextDow(5);
    const a = await api('post', '/appointments', p1, { doctorId: doc, date, slotTime: '15:00' }); made.push(a.body.data.id);
    const b = await api('post', '/appointments', p2, { doctorId: doc, date, slotTime: '15:30' }); made.push(b.body.data.id);
    expect((await api('patch', `/appointments/${a.body.data.id}/reschedule`, p1, { date, slotTime: '15:30' })).status).toBe(409);
    expect((await api('patch', `/appointments/${a.body.data.id}/reschedule`, p1, { date, slotTime: '16:00' })).status).toBe(200);
    expect((await api('patch', `/appointments/${a.body.data.id}/reschedule`, p2, { date, slotTime: '16:00' })).status).toBe(404);
  });
  it('review needs a completed appointment', async () => {
    expect((await api('post', '/reviews', newTok, { doctorId: doc, rating: 5 })).status).toBe(403);
  });
  it('profile: role/unknown fields rejected, wrong current password rejected', async () => {
    expect((await api('patch', '/users/me', newTok, { name: 'Valid Name', role: 'ADMIN' })).status).toBe(400);
    expect((await api('post', '/users/me/password', newTok, { currentPassword: 'wrong-one', newPassword: 'another1' })).status).toBe(400);
    expect((await api('post', '/users/me/password', newTok, { currentPassword: 'secret1', newPassword: 'another1' })).status).toBe(200);
  });
  it('lab status moves forward one step at a time', async () => {
    const t = await prisma.labTest.findFirst();
    const bk = await api('post', '/lab-bookings', newTok, { labTestId: t.id, bookingDate: nextDow(1) }); expect(bk.status).toBe(201);
    expect((await api('patch', `/lab-bookings/${bk.body.data.id}`, admin, { status: 'REPORT_READY' })).status).toBe(400);
    expect((await api('patch', `/lab-bookings/${bk.body.data.id}`, admin, { status: 'SAMPLE_COLLECTED' })).status).toBe(200);
    expect((await api('patch', `/lab-bookings/${bk.body.data.id}`, newTok, { status: 'REPORT_READY' })).status).toBe(403);
  });
  it('dashboards come from the database; deactivated users are locked out', async () => {
    const d = await api('get', '/dashboard', admin); expect(d.status).toBe(200); expect(typeof d.body.data.totalPatients).toBe('number'); expect(d.body.data.appointmentsLast7Days).toHaveLength(7);
    const u = await prisma.user.findUnique({ where: { email } });
    expect((await api('patch', `/admin/users/${u.id}/active`, admin, { isActive: false })).status).toBe(200);
    expect((await api('get', '/dashboard', newTok)).status).toBe(401);
  });
});
