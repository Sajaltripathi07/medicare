import { prisma } from '../config/db.js';
import { HttpError } from '../utils/errors.js';
import { pageOf } from '../utils/paginate.js';

export async function setAppointmentStatus(doctorUser, id, status) {
  const a = await prisma.appointment.findUnique({ where: { id } });
  if (!a || a.doctorId !== doctorUser.doctor?.id) throw new HttpError(404, 'Appointment not found');
  // Conditional update: only CONFIRMED can move forward, so repeats can't double-apply.
  const r = await prisma.appointment.updateMany({ where: { id, status: 'CONFIRMED' }, data: { status } });
  if (!r.count) throw new HttpError(400, `Appointment is already ${a.status.toLowerCase()}`);
  return prisma.appointment.findUnique({ where: { id } });
}

export async function listMyAppointments(user, { when, status, doctorId, date, q, doctor, page, pageSize } = {}) {
  const today = new Date(new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10)); // IST calendar day
  const where = user.role === 'PATIENT' ? { patientId: user.patient.id } : user.role === 'DOCTOR' ? { doctorId: user.doctor.id } : {};
  if (user.role === 'ADMIN') { // admin-only filters
    if (['CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(status)) where.status = status;
    if (/^[0-9a-f-]{36}$/.test(doctorId || '')) where.doctorId = doctorId;
    if (/^\d{4}-\d{2}-\d{2}$/.test(date || '')) where.appointmentDate = new Date(date);
    if (q) where.patient = { user: { name: { contains: String(q), mode: 'insensitive' } } };
    if (doctor) where.doctor = { user: { name: { contains: String(doctor), mode: 'insensitive' } } };
  }
  if (when === 'today') where.appointmentDate = today;
  if (when === 'future') where.appointmentDate = { gt: today };
  if (when === 'upcoming') where.appointmentDate = { gte: today };
  if (when === 'past') where.appointmentDate = { lt: today };
  const pg = pageOf({ page, pageSize }); const dir = when === 'past' ? 'desc' : 'asc';
  const [data, total] = await Promise.all([
    prisma.appointment.findMany({
      where, orderBy: [{ appointmentDate: dir }, { slotTime: dir }], skip: pg.skip, take: pg.take,
      include: { prescription: { select: { id: true } }, doctor: { include: { user: { select: { name: true } } } }, patient: { include: { user: { select: { name: true, phone: true } } } } },
    }),
    prisma.appointment.count({ where })]);
  return { data, meta: { page: pg.page, pageSize: pg.pageSize, total } };
}

export async function createPrescription(doctorUser, { appointmentId, notes, advice, items }) {
  const a = await prisma.appointment.findUnique({ where: { id: appointmentId }, include: { prescription: true } });
  if (!a || a.doctorId !== doctorUser.doctor?.id) throw new HttpError(404, 'Appointment not found');
  if (a.status !== 'COMPLETED') throw new HttpError(400, 'Appointment must be completed first');
  if (a.prescription) throw new HttpError(409, 'Prescription already exists for this appointment');
  const ids = [...new Set(items.map((i) => i.medicineId))];
  if ((await prisma.medicine.count({ where: { id: { in: ids } } })) !== ids.length) throw new HttpError(400, 'Unknown medicine in prescription');
  try {
    return await prisma.prescription.create({
      data: { appointmentId, doctorId: a.doctorId, patientId: a.patientId, notes, advice, items: { create: items } },
      include: { items: { include: { medicine: true } } },
    });
  } catch (e) { if (e.code === 'P2002') throw new HttpError(409, 'Prescription already exists for this appointment'); throw e; }
}

export async function getPrescription(user, id) {
  const p = await prisma.prescription.findUnique({
    where: { id }, include: { items: { include: { medicine: true } }, doctor: { include: { user: { select: { name: true } } } }, patient: { include: { user: { select: { name: true } } } }, appointment: true },
  });
  const allowed = p && (user.role === 'ADMIN' || user.role === 'PHARMACIST' ||
    (user.role === 'PATIENT' && p.patientId === user.patient?.id) || (user.role === 'DOCTOR' && p.doctorId === user.doctor?.id));
  if (!allowed) throw new HttpError(404, 'Prescription not found'); // 404 avoids leaking existence
  return p;
}

export async function listPrescriptions(user, query = {}) {
  const where = user.role === 'PATIENT' ? { patientId: user.patient.id } : user.role === 'DOCTOR' ? { doctorId: user.doctor.id } : {};
  const pg = pageOf(query);
  const [data, total] = await Promise.all([
    prisma.prescription.findMany({ where, orderBy: { createdAt: 'desc' }, skip: pg.skip, take: pg.take,
      include: { items: { select: { id: true } }, doctor: { include: { user: { select: { name: true } } } }, patient: { include: { user: { select: { name: true } } } } } }),
    prisma.prescription.count({ where })]);
  return { data, meta: { page: pg.page, pageSize: pg.pageSize, total } };
}

export async function updatePrescription(doctorUser, id, { notes, advice, items }) {
  const p = await prisma.prescription.findUnique({ where: { id } });
  if (!p || p.doctorId !== doctorUser.doctor?.id) throw new HttpError(404, 'Prescription not found');
  const ids = [...new Set(items.map((i) => i.medicineId))];
  if ((await prisma.medicine.count({ where: { id: { in: ids } } })) !== ids.length) throw new HttpError(400, 'Unknown medicine in prescription');
  return prisma.$transaction(async (tx) => {
    await tx.prescriptionItem.deleteMany({ where: { prescriptionId: id } });
    return tx.prescription.update({ where: { id }, data: { notes, advice, items: { create: items } }, include: { items: { include: { medicine: true } } } });
  });
}
