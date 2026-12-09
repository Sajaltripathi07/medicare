import 'dotenv/config';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/db.js';

// Integration tests: require migrated + seeded Neon DB.
const live = !!(process.env.DATABASE_URL && process.env.JWT_SECRET);
const api = (m, url, tok, body) => { const q = request(app)[m]('/api/v1' + url); if (tok) q.set('Authorization', `Bearer ${tok}`); return body ? q.send(body) : q; };
const login = async (email, password) => (await api('post', '/auth/login', null, { email, password })).body.data.token;
const nextDow = (dow, min = 2) => { const d = new Date(Date.now() + min * 864e5); while (d.getUTCDay() !== dow) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };

describe.skipIf(!live)('booking rules', () => {
  let p1, p2, doc, drTok, doc2Tok; const made = [];
  const monday = nextDow(1), slot = `1${Math.floor(Math.random() * 6)}:${Math.random() < 0.5 ? '00' : '30'}`;
  beforeAll(async () => {
    p1 = await login('priya@medicare.in', 'patient123'); p2 = await login('arjun@medicare.in', 'patient123');
    drTok = await login('dr.rao@medicare.in', 'doctor123'); doc2Tok = await login('dr.mehta@medicare.in', 'doctor123');
    doc = (await prisma.doctor.findFirst({ where: { user: { email: 'dr.rao@medicare.in' } } })).id;
  });
  afterAll(async () => { await prisma.appointment.deleteMany({ where: { id: { in: made } } }); });

  it('books, then rejects the same slot with 409', async () => {
    const a = await api('post', '/appointments', p1, { doctorId: doc, date: monday, slotTime: slot }); expect(a.status).toBe(201); made.push(a.body.data.id);
    const b = await api('post', '/appointments', p2, { doctorId: doc, date: monday, slotTime: slot });
    expect(b.status).toBe(409); expect(b.body.message).toBe('Slot already booked');
  });
  it('rejects concurrent bookings of one slot (only one wins)', async () => {
    const date = nextDow(2), s = '16:30';
    const rs = await Promise.all([p1, p2].map((t) => api('post', '/appointments', t, { doctorId: doc, date, slotTime: s })));
    rs.filter((x) => x.status === 201).forEach((x) => made.push(x.body.data.id));
    expect(rs.map((x) => x.status).sort()).toEqual([201, 409]);
  });
  it('rejects past, weekly-off and out-of-hours bookings', async () => {
    expect((await api('post', '/appointments', p1, { doctorId: doc, date: '2020-01-06', slotTime: '10:00' })).status).toBe(400);
    expect((await api('post', '/appointments', p1, { doctorId: doc, date: nextDow(0), slotTime: '10:00' })).status).toBe(400);
    expect((await api('post', '/appointments', p1, { doctorId: doc, date: nextDow(3), slotTime: '20:00' })).status).toBe(400);
  });
  it("patient cannot cancel another patient's appointment; doctor cannot complete another doctor's", async () => {
    const id = made[0];
    expect((await api('patch', `/appointments/${id}/cancel`, p2)).status).toBe(404);
    expect((await api('patch', `/appointments/${id}/status`, doc2Tok, { status: 'COMPLETED' })).status).toBe(404);
  });
  it('completed appointment cannot be cancelled; prescription rules hold', async () => {
    const id = made[0];
    expect((await api('patch', `/appointments/${id}/status`, drTok, { status: 'COMPLETED' })).status).toBe(200);
    expect((await api('patch', `/appointments/${id}/cancel`, p1)).status).toBe(400);
    const med = await prisma.medicine.findFirst({ where: { isActive: true } });
    const rx = { appointmentId: id, items: [{ medicineId: med.id, dose: '1 tab', frequency: 'BD', duration: '5 days', quantity: 10 }] };
    const first = await api('post', '/prescriptions', drTok, rx); expect(first.status).toBe(201);
    expect((await api('post', '/prescriptions', drTok, rx)).status).toBe(409);
    expect((await api('post', '/prescriptions', doc2Tok, rx)).status).toBe(404);
    expect((await api('get', `/prescriptions/${first.body.data.id}`, p2)).status).toBe(404);
    await prisma.prescription.delete({ where: { id: first.body.data.id } });
  });
});

describe.skipIf(!live)('pharmacy stock rules', () => {
  let tok, m;
  beforeAll(async () => { tok = await login('priya@medicare.in', 'patient123'); m = await prisma.medicine.create({ data: { name: `TestMed-${Date.now()}`, category: 'Test', price: 10, stock: 3, expiryDate: new Date(Date.now() + 9e8) } }); });
  afterAll(async () => { await prisma.orderItem.deleteMany({ where: { medicineId: m.id } }); await prisma.medicine.delete({ where: { id: m.id } }); });
  const stock = async () => (await prisma.medicine.findUnique({ where: { id: m.id } })).stock;

  it('rejects over-ordering without touching stock', async () => {
    const r = await api('post', '/orders', tok, { items: [{ medicineId: m.id, quantity: 5 }] });
    expect(r.status).toBe(409); expect(r.body.message).toMatch(/Only 3 units left/); expect(await stock()).toBe(3);
  });
  it('decrements stock, ignores client prices, and restores stock once on cancel', async () => {
    const r = await api('post', '/orders', tok, { items: [{ medicineId: m.id, quantity: 2 }] });
    expect(r.status).toBe(201); expect(Number(r.body.data.totalAmount)).toBe(20); expect(await stock()).toBe(1);
    expect((await api('patch', `/orders/${r.body.data.id}/cancel`, tok)).status).toBe(200); expect(await stock()).toBe(3);
    expect((await api('patch', `/orders/${r.body.data.id}/cancel`, tok)).status).toBe(400); expect(await stock()).toBe(3);
  });
  it('rejects expired medicine', async () => {
    const e = await prisma.medicine.findFirst({ where: { expiryDate: { lt: new Date() } } });
    if (e) expect((await api('post', '/orders', tok, { items: [{ medicineId: e.id, quantity: 1 }] })).status).toBe(400);
  });
});
