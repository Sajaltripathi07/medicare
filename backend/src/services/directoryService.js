import bcrypt from 'bcryptjs';
import { prisma } from '../config/db.js';
import { HttpError } from '../utils/errors.js';
import { SYMPTOM_MAP } from '../config/symptoms.js';
import { getAvailableSlots } from './appointmentService.js';

const istDow = (offset = 0) => new Date(Date.now() + 5.5 * 36e5 + offset * 864e5).getUTCDay();
const safeUser = { select: { name: true, email: true, phone: true, isActive: true } };

const istDate = (offset = 0) => new Date(Date.now() + 5.5 * 36e5 + offset * 864e5).toISOString().slice(0, 10);
const symptomSpecs = (text) => { const t = String(text || '').toLowerCase(); return [...new Set(Object.entries(SYMPTOM_MAP).filter(([k]) => t.includes(k)).map(([, v]) => v))]; };
async function nextSlot(doctorId) { // first real free slot in the next 8 days
  for (let i = 0; i < 8; i++) { const date = istDate(i); const s = await getAvailableSlots(doctorId, date); if (s.length) return { date, slotTime: s[0] }; }
  return null;
}
export async function specializations() {
  const r = await prisma.doctor.findMany({ where: { isAvailable: true, user: { isActive: true } }, distinct: ['specialization'], select: { specialization: true }, orderBy: { specialization: 'asc' } });
  return r.map((x) => x.specialization);
}
export async function searchDoctors({ q, specialization, symptom, minRating, maxFee, minExperience, available, sort, page = 1 }) {
  const text = q && String(q).trim(); const and = [];
  if (text) and.push({ OR: [{ user: { name: { contains: text, mode: 'insensitive' } } }, { specialization: { contains: text, mode: 'insensitive' } }, ...symptomSpecs(text).map((s) => ({ specialization: { equals: s } }))] });
  if (symptom) { const sp = symptomSpecs(symptom); and.push({ specialization: { in: sp.length ? sp : ['__none__'] } }); }
  const date = available ? istDate(available === 'tomorrow' ? 1 : 0) : null;
  const where = { isAvailable: true, user: { isActive: true }, ...(and.length && { AND: and }),
    ...(specialization && { specialization: { equals: specialization, mode: 'insensitive' } }),
    ...(minRating && { rating: { gte: +minRating } }), ...(maxFee && { consultationFee: { lte: +maxFee } }), ...(minExperience && { experienceYears: { gte: +minExperience } }),
    ...(date && { availability: { some: { isActive: true, dayOfWeek: new Date(`${date}T00:00:00Z`).getUTCDay() } } }) };
  const orderBy = { rating: { rating: 'desc' }, fee: { consultationFee: 'asc' }, experience: { experienceYears: 'desc' } }[sort] || { rating: 'desc' };
  const take = 10, pg = Math.max(1, parseInt(page) || 1), skip = (pg - 1) * take;
  let docs, total;
  if (date) { // availability filter must mean "a free slot exists", not just a working weekday
    const all = await prisma.doctor.findMany({ where, orderBy, include: { user: safeUser } }); const free = [];
    for (const d of all) if ((await getAvailableSlots(d.id, date)).length) free.push(d);
    total = free.length; docs = free.slice(skip, skip + take);
  } else {
    [docs, total] = await Promise.all([prisma.doctor.findMany({ where, orderBy, take, skip, include: { user: safeUser } }), prisma.doctor.count({ where })]);
  }
  const data = await Promise.all(docs.map(async (d) => ({ ...d, nextSlot: await nextSlot(d.id) })));
  return { data, total, page: pg, pageSize: take };
}

export async function getDoctor(id) {
  const d = await prisma.doctor.findUnique({ where: { id }, include: {
    user: safeUser, availability: { where: { isActive: true }, orderBy: { dayOfWeek: 'asc' } },
    reviews: { orderBy: { createdAt: 'desc' }, take: 20, include: { patient: { include: { user: { select: { name: true } } } } } } } });
  if (!d) throw new HttpError(404, 'Doctor not found');
  return d;
}

export async function adminCreateDoctor(b) {
  if (await prisma.user.findUnique({ where: { email: b.email } })) throw new HttpError(409, 'Email already registered');
  const { name, email, phone, password, ...doc } = b;
  return prisma.user.create({
    data: { name, email, phone, role: 'DOCTOR', passwordHash: await bcrypt.hash(password, 10), doctor: { create: doc } },
    select: { id: true, name: true, email: true, doctor: true },
  });
}
export const adminUpdateDoctor = (id, data) => prisma.doctor.update({ where: { id }, data });
export const selfUpdateDoctor = (user, data) => prisma.doctor.update({ where: { id: user.doctor.id }, data });
export async function replaceAvailability(doctorId, rows) {
  return prisma.$transaction([
    prisma.doctorAvailability.deleteMany({ where: { doctorId } }),
    prisma.doctorAvailability.createMany({ data: rows.map((r) => ({ ...r, doctorId })) }),
  ]);
}
export async function setUserActive(id, isActive, actorId) {
  if (id === actorId) throw new HttpError(400, 'You cannot deactivate your own account');
  return prisma.user.update({ where: { id }, data: { isActive }, select: { id: true, isActive: true } });
}

export async function updateProfile(user, { name, phone, ...health }) {
  await prisma.user.update({ where: { id: user.id }, data: { ...(name && { name }), ...(phone && { phone }) } });
  if (user.patient) { // whitelist of patient fields only
    const data = {}; for (const k of ['address', 'age', 'gender', 'bloodGroup', 'allergies', 'emergencyContact']) if (health[k] !== undefined) data[k] = health[k];
    if (Object.keys(data).length) await prisma.patient.update({ where: { id: user.patient.id }, data });
  }
  return { updated: true };
}
export async function changePassword(user, { currentPassword, newPassword }) {
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) throw new HttpError(400, 'Current password is incorrect');
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(newPassword, 10) } });
  return { changed: true };
}

export async function listUsers({ role, q, page = 1 }) {
  const where = { ...(['ADMIN', 'DOCTOR', 'PATIENT', 'PHARMACIST'].includes(role) && { role }),
    ...(q && { OR: [{ name: { contains: String(q), mode: 'insensitive' } }, { email: { contains: String(q), mode: 'insensitive' } }] }) };
  const take = 20, skip = (Math.max(1, +page) - 1) * take;
  const [data, total] = await Promise.all([
    prisma.user.findMany({ where, orderBy: { createdAt: 'desc' }, take, skip, select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true, doctor: { select: { id: true, consultationFee: true, specialization: true } } } }),
    prisma.user.count({ where })]);
  return { data, total, page: +page, pageSize: take };
}
