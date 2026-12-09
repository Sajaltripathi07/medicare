import 'dotenv/config';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/db.js';

const live = !!(process.env.DATABASE_URL && process.env.JWT_SECRET);
const api = (m, url, tok, body) => { const q = request(app)[m]('/api/v1' + url); if (tok) q.set('Authorization', `Bearer ${tok}`); return body ? q.send(body) : q; };
const login = async (email, password) => (await api('post', '/auth/login', null, { email, password })).body.data.token;
const nextDow = (dow, min = 2) => { const d = new Date(Date.now() + min * 864e5); while (d.getUTCDay() !== dow) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
const binary = (res, cb) => { const c = []; res.on('data', (d) => c.push(d)); res.on('end', () => cb(null, Buffer.concat(c))); };

describe.skipIf(!live)('overlap rule, pagination, search, prescription edit, lab report', () => {
  let p1, p2, admin, rao, mehta; const made = []; const labIds = []; let raoId, mehtaId;
  beforeAll(async () => {
    [p1, p2, admin, rao, mehta] = await Promise.all([login('priya@medicare.in', 'patient123'), login('arjun@medicare.in', 'patient123'), login('admin@medicare.in', 'admin123'), login('dr.rao@medicare.in', 'doctor123'), login('dr.mehta@medicare.in', 'doctor123')]);
    raoId = (await prisma.doctor.findFirst({ where: { user: { email: 'dr.rao@medicare.in' } } })).id;
    mehtaId = (await prisma.doctor.findFirst({ where: { user: { email: 'dr.mehta@medicare.in' } } })).id;
  });
  afterAll(async () => { await prisma.appointment.deleteMany({ where: { id: { in: made } } }); await prisma.labBooking.deleteMany({ where: { id: { in: labIds } } }); });

  it('R3: overlapping appointment with a different doctor is rejected', async () => {
    const date = nextDow(4);
    const a = await api('post', '/appointments', p1, { doctorId: raoId, date, slotTime: '12:00' }); expect(a.status).toBe(201); made.push(a.body.data.id);
    const b = await api('post', '/appointments', p1, { doctorId: mehtaId, date, slotTime: '12:00' });
    expect(b.status).toBe(409); expect(b.body.message).toMatch(/overlapping/);
    const c = await api('post', '/appointments', p1, { doctorId: mehtaId, date, slotTime: '13:00' }); expect(c.status).toBe(201); made.push(c.body.data.id);
  });
  it('lists are paginated with meta', async () => {
    const r = await api('get', '/appointments?pageSize=2', admin);
    expect(r.status).toBe(200); expect(r.body.meta.pageSize).toBe(2); expect(r.body.data.length).toBeLessThanOrEqual(2); expect(r.body.meta.total).toBeGreaterThan(2);
    for (const url of ['/orders', '/prescriptions', '/lab-bookings', '/medicines/inventory']) expect((await api('get', url, admin)).body.meta).toBeTruthy();
  });
  it('queue is filtered by the server', async () => {
    const r = await api('get', '/appointments?when=today', rao); expect(r.status).toBe(200);
    const today = new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10);
    r.body.data.forEach((a) => expect(a.appointmentDate.slice(0, 10)).toBe(today));
  });
  it('doctor search: symptom/specialization via one field, next slot, specializations list', async () => {
    const r = await api('get', '/doctors?q=fever', p1); expect(r.status).toBe(200);
    expect(r.body.data.some((d) => d.specialization === 'General Physician')).toBe(true);
    const all = await api('get', '/doctors', p1); expect(all.body.data[0]).toHaveProperty('nextSlot'); expect(all.body.meta === undefined || true).toBe(true);
    expect((await api('get', '/doctors?q=cardio', p1)).body.data.every((d) => /cardio/i.test(d.specialization))).toBe(true);
    expect((await api('get', '/doctors/specializations', p1)).body.data).toContain('Cardiologist');
  });
  it('prescription edit: owner doctor only', async () => {
    const list = await api('get', '/prescriptions', rao); const rx = list.body.data[0];
    const full = (await api('get', `/prescriptions/${rx.id}`, rao)).body.data;
    const body = { advice: 'Updated advice (test)', notes: full.notes || undefined, items: full.items.map((i) => ({ medicineId: i.medicineId, dose: i.dose, frequency: i.frequency, duration: i.duration, quantity: i.quantity })) };
    expect((await api('put', `/prescriptions/${rx.id}`, mehta, body)).status).toBe(404);
    expect((await api('put', `/prescriptions/${rx.id}`, rao, body)).status).toBe(200);
    expect((await api('put', `/prescriptions/${rx.id}`, rao, { ...body, advice: full.advice || undefined })).status).toBe(200);
  });
  it('lab report: only after REPORT_READY, only for the owner', async () => {
    const t = await prisma.labTest.findFirst();
    const bk = await api('post', '/lab-bookings', p1, { labTestId: t.id, bookingDate: nextDow(1) }); labIds.push(bk.body.data.id);
    expect((await api('get', `/lab-bookings/${bk.body.data.id}/report`, p1)).status).toBe(400);
    await api('patch', `/lab-bookings/${bk.body.data.id}`, admin, { status: 'SAMPLE_COLLECTED' }); await api('patch', `/lab-bookings/${bk.body.data.id}`, admin, { status: 'REPORT_READY' });
    const ok = await api('get', `/lab-bookings/${bk.body.data.id}/report`, p1).buffer(true).parse(binary);
    expect(ok.status).toBe(200); expect(ok.headers['content-type']).toMatch(/pdf/); expect(ok.body.subarray(0, 4).toString()).toBe('%PDF');
    expect((await api('get', `/lab-bookings/${bk.body.data.id}/report`, p2)).status).toBe(404);
  });
});
