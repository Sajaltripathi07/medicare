import { Router } from 'express';
import { prisma } from '../config/db.js';
import { protect } from '../middleware/auth.js';
import { asyncH } from '../utils/errors.js';
import { registerSchema, loginSchema, bookSchema } from '../validators/schemas.js';
import * as auth from '../services/authService.js';
import * as appt from '../services/appointmentService.js';

const r = Router();
const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });

r.get('/health', (_q, res) => ok(res, { status: 'ok' }));
r.get('/health/db', asyncH(async (_q, res) => { // real read/write-path connectivity check against Neon
  await prisma.$queryRaw`SELECT 1`; ok(res, { database: 'connected' });
}));

r.post('/auth/register', asyncH(async (q, res) => ok(res, await auth.registerPatient(registerSchema.parse(q.body)), 201)));
r.post('/auth/login', asyncH(async (q, res) => ok(res, await auth.login(loginSchema.parse(q.body)))));
r.get('/auth/me', protect(), (q, res) => { const { passwordHash, ...u } = q.user; ok(res, u); });

r.get('/doctors/:id/slots', protect(), asyncH(async (q, res) =>
  ok(res, await appt.getAvailableSlots(q.params.id, String(q.query.date)))));

r.post('/appointments', protect('PATIENT'), asyncH(async (q, res) =>
  ok(res, await appt.bookAppointment(q.user.patient.id, bookSchema.parse(q.body)), 201)));
r.patch('/appointments/:id/cancel', protect('PATIENT', 'ADMIN'), asyncH(async (q, res) =>
  ok(res, await appt.cancelAppointment(q.user, q.params.id))));

import more from './more.js';
r.use(more);
import extra from './extra.js';
r.use(extra);
export default r;
