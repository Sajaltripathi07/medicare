import { prisma } from '../config/db.js';
import { HttpError } from '../utils/errors.js';
import { pageOf } from '../utils/paginate.js';
import { simplePdf } from '../utils/pdf.js';

const todayUTC = () => new Date(new Date().toISOString().slice(0, 10));
const NEXT = { BOOKED: 'SAMPLE_COLLECTED', SAMPLE_COLLECTED: 'REPORT_READY' };

export async function bookLab(patientId, { labTestId, bookingDate }) {
  const t = await prisma.labTest.findUnique({ where: { id: labTestId } });
  if (!t || !t.isActive) throw new HttpError(404, 'Lab test not found');
  if (new Date(bookingDate) < todayUTC()) throw new HttpError(400, 'Booking date cannot be in the past');
  return prisma.labBooking.create({ data: { patientId, labTestId, bookingDate: new Date(bookingDate) } });
}
export async function doctorOrdersLab(doctorUser, { appointmentId, labTestId, bookingDate }) {
  const a = await prisma.appointment.findUnique({ where: { id: appointmentId } });
  if (!a || a.doctorId !== doctorUser.doctor?.id || !['CONFIRMED', 'COMPLETED'].includes(a.status)) throw new HttpError(404, 'Appointment not found');
  return bookLab(a.patientId, { labTestId, bookingDate });
}
export async function listLab(user, query = {}) {
  const where = user.role === 'PATIENT' ? { patientId: user.patient.id }
    : user.role === 'DOCTOR' ? { patient: { appointments: { some: { doctorId: user.doctor.id } } } } : {};
  const pg = pageOf(query, 50);
  const [data, total] = await Promise.all([
    prisma.labBooking.findMany({ where, orderBy: { createdAt: 'desc' }, skip: pg.skip, take: pg.take, include: { labTest: true, patient: { include: { user: { select: { name: true } } } } } }),
    prisma.labBooking.count({ where })]);
  return { data, meta: { page: pg.page, pageSize: pg.pageSize, total } };
}
export async function reportFor(user, id) { // simulated report; ownership enforced
  const b = await prisma.labBooking.findUnique({ where: { id }, include: { labTest: true, patient: { include: { user: { select: { name: true } } } } } });
  const allowed = b && (user.role === 'ADMIN' || (user.role === 'PATIENT' && b.patientId === user.patient?.id)
    || (user.role === 'DOCTOR' && (await prisma.appointment.count({ where: { doctorId: user.doctor.id, patientId: b.patientId } })) > 0));
  if (!allowed) throw new HttpError(404, 'Booking not found');
  if (b.status !== 'REPORT_READY') throw new HttpError(400, 'Report is not ready yet');
  return simplePdf(['MediCare Laboratory - Report (simulated)', '', `Patient: ${b.patient.user.name}`, `Test: ${b.labTest.name}`, `Booking date: ${b.bookingDate.toISOString().slice(0, 10)}`, `Report ID: ${b.id}`, '', 'This is a demo document. No real laboratory result is contained here.']);
}
export async function advanceLab(id, { status, reportUrl }) {
  const b = await prisma.labBooking.findUnique({ where: { id } });
  if (!b) throw new HttpError(404, 'Booking not found');
  if (status && NEXT[b.status] !== status) throw new HttpError(400, `Invalid transition ${b.status} -> ${status}`);
  return prisma.labBooking.update({ where: { id }, data: { ...(status && { status }), ...(reportUrl && { reportUrl }) } });
}

export async function addReview(patientId, { doctorId, rating, comment }) {
  const done = await prisma.appointment.count({ where: { patientId, doctorId, status: 'COMPLETED' } });
  if (!done) throw new HttpError(403, 'You can review a doctor only after a completed appointment');
  if (await prisma.review.findFirst({ where: { patientId, doctorId } })) throw new HttpError(409, 'You already reviewed this doctor');
  return prisma.$transaction(async (tx) => {
    const r = await tx.review.create({ data: { patientId, doctorId, rating, comment } });
    const { _avg } = await tx.review.aggregate({ where: { doctorId }, _avg: { rating: true } });
    await tx.doctor.update({ where: { id: doctorId }, data: { rating: _avg.rating } });
    return r;
  });
}

export async function inventory({ filter, q, page, pageSize } = {}) {
  const where = { ...(filter === 'low' ? { isActive: true, stock: { lt: 10 } } : filter === 'expired' ? { expiryDate: { lt: todayUTC() } } : {}), ...(q && { name: { contains: String(q), mode: 'insensitive' } }) };
  const pg = pageOf({ page, pageSize }, 50);
  const [data, total] = await Promise.all([prisma.medicine.findMany({ where, orderBy: { name: 'asc' }, skip: pg.skip, take: pg.take }), prisma.medicine.count({ where })]);
  return { data, meta: { page: pg.page, pageSize: pg.pageSize, total } };
}

const sum = (rows, f) => rows.reduce((a, r) => a + Number(f(r)), 0);
export async function dashboard(user) {
  const today = todayUTC();
  if (user.role === 'PATIENT') {
    const pid = user.patient.id, monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
    const [upcoming, rx, labReady, orders, recent] = await Promise.all([
      prisma.appointment.findMany({ where: { patientId: pid, status: 'CONFIRMED', appointmentDate: { gte: today } }, orderBy: [{ appointmentDate: 'asc' }, { slotTime: 'asc' }], include: { doctor: { include: { user: { select: { name: true } } } } } }),
      prisma.prescription.count({ where: { patientId: pid } }),
      prisma.labBooking.count({ where: { patientId: pid, status: 'REPORT_READY' } }),
      prisma.order.findMany({ where: { patientId: pid, status: { not: 'CANCELLED' }, createdAt: { gte: monthStart } } }),
      prisma.appointment.findMany({ where: { patientId: pid, status: { in: ['COMPLETED', 'CANCELLED', 'NO_SHOW'] } }, orderBy: { appointmentDate: 'desc' }, take: 5, include: { doctor: { include: { user: { select: { name: true } } } } } }),
    ]);
    return { upcomingCount: upcoming.length, nextAppointment: upcoming[0] || null, activePrescriptions: rx, labReportsReady: labReady, medicineSpendThisMonth: sum(orders, (o) => o.totalAmount), recentVisits: recent };
  }
  if (user.role === 'DOCTOR') {
    const did = user.doctor.id;
    const [queue, upcoming, completed, pts, recent] = await Promise.all([
      prisma.appointment.findMany({ where: { doctorId: did, appointmentDate: today, status: { in: ['CONFIRMED', 'COMPLETED'] } }, orderBy: { slotTime: 'asc' }, include: { patient: { include: { user: { select: { name: true } } } } } }),
      prisma.appointment.count({ where: { doctorId: did, status: 'CONFIRMED', appointmentDate: { gt: today } } }),
      prisma.appointment.count({ where: { doctorId: did, status: 'COMPLETED' } }),
      prisma.appointment.findMany({ where: { doctorId: did }, distinct: ['patientId'], select: { patientId: true } }),
      prisma.appointment.findMany({ where: { doctorId: did, status: 'COMPLETED' }, orderBy: { appointmentDate: 'desc' }, take: 5 }),
    ]);
    return { todaysAppointments: queue.length, queue, upcomingAppointments: upcoming, completedAppointments: completed, patientCount: pts.length, recentConsultations: recent };
  }
  if (user.role === 'PHARMACIST') {
    const [total, low, expired, pending, delivered, recent] = await Promise.all([
      prisma.medicine.count({ where: { isActive: true } }), prisma.medicine.count({ where: { isActive: true, stock: { lt: 10 } } }),
      prisma.medicine.count({ where: { expiryDate: { lt: today } } }), prisma.order.count({ where: { status: 'PENDING' } }),
      prisma.order.count({ where: { status: 'DELIVERED' } }), prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
    ]);
    return { totalMedicines: total, lowStock: low, expired, pendingOrders: pending, deliveredOrders: delivered, recentOrders: recent };
  }
  // ADMIN. Revenue = consultation fees of COMPLETED appointments + totalAmount of non-CANCELLED orders.
  const from = new Date(today.getTime() - 6 * 864e5);
  const [patients, doctors, todayCount, completed, orderAgg, week, allAppts, latest, low, regs, orders, weekRev, weekOrders] = await Promise.all([
    prisma.user.count({ where: { role: 'PATIENT' } }), prisma.user.count({ where: { role: 'DOCTOR' } }),
    prisma.appointment.count({ where: { appointmentDate: today } }),
    prisma.appointment.findMany({ where: { status: 'COMPLETED' }, select: { doctor: { select: { consultationFee: true } } } }),
    prisma.order.aggregate({ _sum: { totalAmount: true }, where: { status: { not: 'CANCELLED' } } }),
    prisma.appointment.findMany({ where: { appointmentDate: { gte: from } }, select: { appointmentDate: true } }),
    prisma.appointment.findMany({ distinct: ['patientId', 'doctorId'], select: { doctor: { select: { specialization: true } } } }),
    prisma.appointment.findMany({ orderBy: { createdAt: 'desc' }, take: 10, include: { doctor: { include: { user: { select: { name: true } } } }, patient: { include: { user: { select: { name: true } } } } } }),
    prisma.medicine.findMany({ where: { isActive: true, stock: { lt: 10 } }, take: 10 }),
    prisma.user.findMany({ orderBy: { createdAt: 'desc' }, take: 10, select: { id: true, name: true, role: true, createdAt: true } }),
    prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 10 }),
    prisma.appointment.findMany({ where: { status: 'COMPLETED', appointmentDate: { gte: from } }, select: { appointmentDate: true, doctor: { select: { consultationFee: true } } } }),
    prisma.order.findMany({ where: { status: { not: 'CANCELLED' }, createdAt: { gte: from } }, select: { createdAt: true, totalAmount: true } }),
  ]);
  const days = {}; for (let i = 0; i < 7; i++) days[new Date(from.getTime() + i * 864e5).toISOString().slice(0, 10)] = 0;
  week.forEach((a) => { const k = a.appointmentDate.toISOString().slice(0, 10); if (k in days) days[k]++; });
  const revDays = Object.fromEntries(Object.keys(days).map((k) => [k, 0]));
  weekRev.forEach((a) => { const k = a.appointmentDate.toISOString().slice(0, 10); if (k in revDays) revDays[k] += Number(a.doctor.consultationFee); });
  weekOrders.forEach((o) => { const k = o.createdAt.toISOString().slice(0, 10); if (k in revDays) revDays[k] += Number(o.totalAmount); });
  const bySpec = {}; allAppts.forEach((a) => { bySpec[a.doctor.specialization] = (bySpec[a.doctor.specialization] || 0) + 1; });
  return {
    totalPatients: patients, totalDoctors: doctors, todaysAppointments: todayCount,
    revenue: sum(completed, (a) => a.doctor.consultationFee) + Number(orderAgg._sum.totalAmount || 0),
    appointmentsLast7Days: Object.entries(days).map(([date, count]) => ({ date, count })),
    patientsBySpecialization: Object.entries(bySpec).map(([name, value]) => ({ name, value })),
    revenueLast7Days: Object.entries(revDays).map(([date, amount]) => ({ date, amount })),
    latestAppointments: latest, lowStockMedicines: low, recentRegistrations: regs, recentOrders: orders,
  };
}
