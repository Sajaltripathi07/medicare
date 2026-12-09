import { Router } from 'express';
import { z } from 'zod';
import { protect } from '../middleware/auth.js';
import { asyncH } from '../utils/errors.js';
import * as clinical from '../services/clinicalService.js';
import * as orders from '../services/orderService.js';

const r = Router();
const ok = (res, data, status = 200, meta) => res.status(status).json({ success: true, data, ...(meta && { meta }) });
const page = (res, r) => ok(res, r.data, 200, r.meta);
const id = z.string().uuid();

r.get('/appointments', protect('PATIENT', 'DOCTOR', 'ADMIN'), asyncH(async (q, res) => page(res, await clinical.listMyAppointments(q.user, q.query))));
r.patch('/appointments/:id/status', protect('DOCTOR'), asyncH(async (q, res) => {
  const { status } = z.object({ status: z.enum(['COMPLETED', 'NO_SHOW']) }).strict().parse(q.body);
  ok(res, await clinical.setAppointmentStatus(q.user, id.parse(q.params.id), status));
}));

const rxSchema = z.object({
  appointmentId: id, notes: z.string().max(2000).optional(), advice: z.string().max(2000).optional(),
  items: z.array(z.object({ medicineId: id, dose: z.string().min(1), frequency: z.string().min(1), duration: z.string().min(1), quantity: z.number().int().positive() }).strict()).min(1),
}).strict();
r.post('/prescriptions', protect('DOCTOR'), asyncH(async (q, res) => ok(res, await clinical.createPrescription(q.user, rxSchema.parse(q.body)), 201)));
r.get('/prescriptions', protect(), asyncH(async (q, res) => page(res, await clinical.listPrescriptions(q.user, q.query))));
r.put('/prescriptions/:id', protect('DOCTOR'), asyncH(async (q, res) => ok(res, await clinical.updatePrescription(q.user, id.parse(q.params.id), rxSchema.omit({ appointmentId: true }).parse(q.body)))));
r.get('/prescriptions/:id', protect(), asyncH(async (q, res) => ok(res, await clinical.getPrescription(q.user, id.parse(q.params.id)))));

r.get('/medicines', protect(), asyncH(async (q, res) => ok(res, await orders.searchMedicines(q.query))));
const orderSchema = z.object({ prescriptionId: id.optional(), items: z.array(z.object({ medicineId: id, quantity: z.number().int().positive().max(100) }).strict()).min(1) }).strict();
r.post('/orders', protect('PATIENT'), asyncH(async (q, res) => ok(res, await orders.checkout(q.user.patient.id, orderSchema.parse(q.body)), 201)));
r.get('/orders', protect('PATIENT', 'PHARMACIST', 'ADMIN'), asyncH(async (q, res) => page(res, await orders.listOrders(q.user, q.query))));
r.patch('/orders/:id/fulfil', protect('PHARMACIST', 'ADMIN'), asyncH(async (q, res) => ok(res, await orders.fulfilOrder(id.parse(q.params.id)))));
r.patch('/orders/:id/cancel', protect('PATIENT', 'PHARMACIST', 'ADMIN'), asyncH(async (q, res) => ok(res, await orders.cancelOrder(q.user, id.parse(q.params.id)))));
export default r;
