import { Router } from 'express';
import { z } from 'zod';
import { protect } from '../middleware/auth.js';
import { asyncH } from '../utils/errors.js';
import { prisma } from '../config/db.js';
import * as dir from '../services/directoryService.js';
import * as misc from '../services/miscService.js';
import * as appt from '../services/appointmentService.js';

const r = Router();
const ok = (res, data, s = 200, meta) => res.status(s).json({ success: true, data, ...(meta && { meta }) });
const page = (res, r) => ok(res, r.data, 200, r.meta);
const id = z.string().uuid();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const phone = z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');
const A = asyncH;

// Doctors
r.get('/doctors', protect(), A(async (q, res) => ok(res, await dir.searchDoctors(q.query))));
r.get('/doctors/specializations', protect(), A(async (_q, res) => ok(res, await dir.specializations())));
r.get('/doctors/:id', protect(), A(async (q, res) => ok(res, await dir.getDoctor(id.parse(q.params.id)))));
const docFields = { specialization: z.string().min(2), qualifications: z.string().min(2), experienceYears: z.number().int().min(0), consultationFee: z.number().positive(), bio: z.string().optional(), timings: z.string().optional() };
r.post('/admin/doctors', protect('ADMIN'), A(async (q, res) => ok(res, await dir.adminCreateDoctor(
  z.object({ name: z.string().min(2), email: z.string().email().toLowerCase(), phone, password: z.string().min(6), ...docFields }).strict().parse(q.body)), 201)));
r.patch('/admin/doctors/:id', protect('ADMIN'), A(async (q, res) => ok(res, await dir.adminUpdateDoctor(id.parse(q.params.id), z.object({ ...docFields, isAvailable: z.boolean() }).partial().strict().parse(q.body)))));
r.patch('/doctors/me', protect('DOCTOR'), A(async (q, res) => ok(res, await dir.selfUpdateDoctor(q.user, z.object({ bio: z.string(), timings: z.string(), specialization: z.string().min(2), consultationFee: z.number().positive() }).partial().strict().parse(q.body)))));
r.put('/doctor-availability/:doctorId', protect('ADMIN'), A(async (q, res) => ok(res, await dir.replaceAvailability(id.parse(q.params.doctorId),
  z.array(z.object({ dayOfWeek: z.number().int().min(0).max(6), startTime: z.string().regex(/^\d{2}:\d{2}$/), endTime: z.string().regex(/^\d{2}:\d{2}$/), slotDurationMinutes: z.number().int().min(10).max(120) }).strict()).parse(q.body)))));
r.get('/admin/users', protect('ADMIN'), A(async (q, res) => ok(res, await dir.listUsers(q.query))));
r.patch('/admin/users/:id/active', protect('ADMIN'), A(async (q, res) => ok(res, await dir.setUserActive(id.parse(q.params.id), z.object({ isActive: z.boolean() }).strict().parse(q.body).isActive, q.user.id))));

// Profile (role is never accepted)
r.patch('/users/me', protect(), A(async (q, res) => ok(res, await dir.updateProfile(q.user, z.object({ name: z.string().min(2), phone, address: z.string().max(300), age: z.number().int().min(0).max(130), gender: z.string().max(20), bloodGroup: z.string().max(5), allergies: z.string().max(300), emergencyContact: z.string().max(100) }).partial().strict().parse(q.body)))));
r.post('/users/me/password', protect(), A(async (q, res) => ok(res, await dir.changePassword(q.user, z.object({ currentPassword: z.string(), newPassword: z.string().min(6) }).strict().parse(q.body)))));

// Reschedule
r.patch('/appointments/:id/reschedule', protect('PATIENT', 'ADMIN'), A(async (q, res) => ok(res, await appt.rescheduleAppointment(q.user, id.parse(q.params.id), z.object({ date, slotTime: z.string().regex(/^\d{2}:\d{2}$/) }).strict().parse(q.body)))));

// Medicines (inventory)
const med = { name: z.string().min(2), category: z.string().min(2), description: z.string().optional(), price: z.number().positive(), stock: z.number().int().min(0), expiryDate: date, isActive: z.boolean() };
r.get('/medicines/inventory', protect('PHARMACIST', 'ADMIN'), A(async (q, res) => page(res, await misc.inventory(q.query))));
r.post('/medicines', protect('PHARMACIST', 'ADMIN'), A(async (q, res) => { const b = z.object(med).omit({ isActive: true }).strict().parse(q.body); ok(res, await prisma.medicine.create({ data: { ...b, expiryDate: new Date(b.expiryDate) } }), 201); }));
r.patch('/medicines/:id', protect('PHARMACIST', 'ADMIN'), A(async (q, res) => { const b = z.object(med).partial().strict().parse(q.body); ok(res, await prisma.medicine.update({ where: { id: id.parse(q.params.id) }, data: { ...b, ...(b.expiryDate && { expiryDate: new Date(b.expiryDate) }) } })); }));

// Labs
r.get('/lab-tests', protect(), A(async (_q, res) => ok(res, await prisma.labTest.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } }))));
r.post('/lab-bookings', protect('PATIENT'), A(async (q, res) => ok(res, await misc.bookLab(q.user.patient.id, z.object({ labTestId: id, bookingDate: date }).strict().parse(q.body)), 201)));
r.post('/lab-bookings/order', protect('DOCTOR'), A(async (q, res) => ok(res, await misc.doctorOrdersLab(q.user, z.object({ appointmentId: id, labTestId: id, bookingDate: date }).strict().parse(q.body)), 201)));
r.get('/lab-bookings', protect('PATIENT', 'DOCTOR', 'ADMIN'), A(async (q, res) => page(res, await misc.listLab(q.user, q.query))));
r.get('/lab-bookings/:id/report', protect('PATIENT', 'DOCTOR', 'ADMIN'), A(async (q, res) => { const pdf = await misc.reportFor(q.user, id.parse(q.params.id)); res.type('application/pdf').send(pdf); }));
r.patch('/lab-bookings/:id', protect('ADMIN'), A(async (q, res) => ok(res, await misc.advanceLab(id.parse(q.params.id), z.object({ status: z.enum(['SAMPLE_COLLECTED', 'REPORT_READY']).optional(), reportUrl: z.string().url().optional() }).strict().parse(q.body)))));

// Reviews & dashboard
r.post('/reviews', protect('PATIENT'), A(async (q, res) => ok(res, await misc.addReview(q.user.patient.id, z.object({ doctorId: id, rating: z.number().int().min(1).max(5), comment: z.string().max(1000).optional() }).strict().parse(q.body)), 201)));
r.get('/dashboard', protect(), A(async (q, res) => ok(res, await misc.dashboard(q.user))));
export default r;
