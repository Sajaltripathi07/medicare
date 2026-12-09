import { prisma } from '../config/db.js';
import { HttpError } from '../utils/errors.js';

const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const toHHmm = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const dayOfWeek = (d) => new Date(`${d}T00:00:00Z`).getUTCDay();
const isPast = (d, t) => new Date(`${d}T${t}:00+05:30`) <= new Date(); // IST clinic time

async function windowsFor(doctorId, date) {
  return prisma.doctorAvailability.findMany({ where: { doctorId, dayOfWeek: dayOfWeek(date), isActive: true } });
}

export async function getAvailableSlots(doctorId, date) {
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId }, include: { user: true } });
  if (!doctor || !doctor.isAvailable || !doctor.user.isActive) return [];
  const windows = await windowsFor(doctorId, date);       // none => weekly off day
  const booked = await prisma.appointment.findMany({
    where: { doctorId, appointmentDate: new Date(date), status: { in: ['CONFIRMED', 'COMPLETED'] } }, select: { slotTime: true },
  });
  const taken = new Set(booked.map((b) => b.slotTime));
  const slots = [];
  for (const w of windows) {
    for (let t = toMin(w.startTime); t + w.slotDurationMinutes <= toMin(w.endTime); t += w.slotDurationMinutes) {
      const s = toHHmm(t);
      if (!taken.has(s) && !isPast(date, s)) slots.push(s);
    }
  }
  return slots.sort();
}

async function durationAt(db, doctorId, date, time) {
  const ws = await db.doctorAvailability.findMany({ where: { doctorId, dayOfWeek: dayOfWeek(date), isActive: true } });
  const t = toMin(time); const w = ws.find((x) => t >= toMin(x.startTime) && t < toMin(x.endTime));
  return w ? w.slotDurationMinutes : 30;
}
// R3: a patient cannot hold two active appointments whose time ranges overlap, even with different doctors.
async function assertNoOverlap(db, patientId, doctorId, date, slotTime, excludeId) {
  const start = toMin(slotTime), end = start + (await durationAt(db, doctorId, date, slotTime));
  const others = await db.appointment.findMany({ where: { patientId, appointmentDate: new Date(date), status: 'CONFIRMED', ...(excludeId && { id: { not: excludeId } }) } });
  for (const o of others) {
    const s = toMin(o.slotTime), e = s + (await durationAt(db, o.doctorId, date, o.slotTime));
    if (start < e && s < end) throw new HttpError(409, 'You already have an overlapping appointment at this time');
  }
}

async function assertBookable(doctorId, date, slotTime) {
  if (isPast(date, slotTime)) throw new HttpError(400, 'Cannot book a past slot');
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId }, include: { user: true } });
  if (!doctor || !doctor.isAvailable || !doctor.user.isActive) throw new HttpError(400, 'Doctor is unavailable');
  const windows = await windowsFor(doctorId, date);
  if (!windows.length) throw new HttpError(400, 'Doctor is off on this day');
  const valid = windows.some((w) => {
    const t = toMin(slotTime);
    return t >= toMin(w.startTime) && t + w.slotDurationMinutes <= toMin(w.endTime) && (t - toMin(w.startTime)) % w.slotDurationMinutes === 0;
  });
  if (!valid) throw new HttpError(400, 'Slot is outside doctor timings');
}

export async function bookAppointment(patientId, { doctorId, date, slotTime, reason }) {
  await assertBookable(doctorId, date, slotTime);
  try {
    return await prisma.$transaction(async (tx) => {
      await assertNoOverlap(tx, patientId, doctorId, date, slotTime);
      // The partial unique index is the final guard against concurrent double-booking.
      return tx.appointment.create({ data: { patientId, doctorId, appointmentDate: new Date(date), slotTime, reason } });
    });
  } catch (e) {
    if (e.code === 'P2002') throw new HttpError(409, 'Slot already booked');
    throw e;
  }
}

export async function cancelAppointment(user, id) {
  const appt = await prisma.appointment.findUnique({ where: { id } });
  if (!appt || (user.role === 'PATIENT' && appt.patientId !== user.patient?.id)) throw new HttpError(404, 'Appointment not found');
  if (appt.status !== 'CONFIRMED') throw new HttpError(400, `Cannot cancel a ${appt.status.toLowerCase()} appointment`);
  return prisma.appointment.update({ where: { id }, data: { status: 'CANCELLED' } });
}

export async function rescheduleAppointment(user, id, { date, slotTime }) {
  const appt = await prisma.appointment.findUnique({ where: { id } });
  if (!appt || (user.role === 'PATIENT' && appt.patientId !== user.patient?.id)) throw new HttpError(404, 'Appointment not found');
  if (appt.status !== 'CONFIRMED') throw new HttpError(400, `Cannot reschedule a ${appt.status.toLowerCase()} appointment`);
  await assertBookable(appt.doctorId, date, slotTime);
  await assertNoOverlap(prisma, appt.patientId, appt.doctorId, date, slotTime, id);
  try {
    return await prisma.appointment.update({ where: { id }, data: { appointmentDate: new Date(date), slotTime } });
  } catch (e) { if (e.code === 'P2002') throw new HttpError(409, 'Slot already booked'); throw e; }
}
