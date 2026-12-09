// DEMO DATA ONLY. Demo passwords below must be changed/removed before any real deployment.
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { applyConstraints } from './constraints.js';
const prisma = new PrismaClient();
await applyConstraints(); // partial unique index (double-booking guard) + CHECK constraints
const hash = (p) => bcrypt.hashSync(p, 10);
const addDays = (n) => new Date(Date.now() + n * 864e5);

async function user(email, name, phone, role, pw, extra = {}) {
  return prisma.user.upsert({ where: { email }, update: {}, create: { email, name, phone, role, passwordHash: hash(pw), ...extra } });
}

const doctors = [
  ['dr.rao@medicare.in', 'Dr. Suresh Rao', '9876500001', 'Cardiologist', 'MBBS, MD, DM (Cardiology)', 15, 900],
  ['dr.mehta@medicare.in', 'Dr. Anita Mehta', '9876500002', 'Dermatologist', 'MBBS, MD (Dermatology)', 9, 600],
  ['dr.iyer@medicare.in', 'Dr. Karthik Iyer', '9876500003', 'Neurologist', 'MBBS, DM (Neurology)', 12, 1000],
  ['dr.khan@medicare.in', 'Dr. Farah Khan', '9876500004', 'Pediatrician', 'MBBS, DCH', 8, 500],
  ['dr.singh@medicare.in', 'Dr. Harpreet Singh', '9876500005', 'Orthopedic', 'MBBS, MS (Ortho)', 14, 800],
  ['dr.shah@medicare.in', 'Dr. Kavya Shah', '9876500006', 'General Physician', 'MBBS, MD (Medicine)', 7, 500],
];
const patients = [
  ['priya@medicare.in', 'Priya Nair', '9811100001'], ['arjun@medicare.in', 'Arjun Verma', '9811100002'],
  ['sneha@medicare.in', 'Sneha Patil', '9811100003'], ['rohit@medicare.in', 'Rohit Gupta', '9811100004'],
  ['meena@medicare.in', 'Meena Reddy', '9811100005'],
];
const medicines = [ // [name, category, price, stock, expiry offset days]
  ['Paracetamol 500mg', 'Analgesic', 25, 200, 400], ['Amoxicillin 500mg', 'Antibiotic', 85, 120, 300],
  ['Atorvastatin 10mg', 'Cardiac', 110, 80, 500], ['Aspirin 75mg', 'Cardiac', 30, 150, 450],
  ['Metformin 500mg', 'Diabetes', 45, 90, 380], ['Cetirizine 10mg', 'Antihistamine', 20, 300, 600],
  ['Omeprazole 20mg', 'Gastro', 60, 110, 350], ['Amlodipine 5mg', 'Cardiac', 55, 7, 420],
  ['Azithromycin 500mg', 'Antibiotic', 120, 5, 280], ['Ibuprofen 400mg', 'Analgesic', 35, 140, 330],
  ['Vitamin D3 60K', 'Supplement', 70, 95, 480], ['Pantoprazole 40mg', 'Gastro', 75, 100, 360],
  ['Losartan 50mg', 'Cardiac', 65, 0, 400], ['Cough Syrup 100ml', 'Respiratory', 90, 60, 250],
  ['Old Batch Antacid', 'Gastro', 40, 25, -30],
];
const labs = [['CBC', 350, 12], ['Lipid Profile', 600, 24], ['HbA1c', 500, 24], ['LFT', 700, 24], ['Thyroid Profile', 650, 24], ['Vitamin D', 1100, 48]];

await user('admin@medicare.in', 'Admin User', '9800000001', 'ADMIN', 'admin123');
await user('pharma@medicare.in', 'Pharmacist Kiran', '9800000002', 'PHARMACIST', 'pharma123');
for (const [email, name, phone, spec, qual, exp, fee] of doctors) {
  const u = await user(email, name, phone, 'DOCTOR', 'doctor123');
  const d = await prisma.doctor.upsert({
    where: { userId: u.id }, update: {},
    create: { userId: u.id, specialization: spec, qualifications: qual, experienceYears: exp, consultationFee: fee, rating: 4.5, bio: `${name} is an experienced ${spec}.`, timings: 'Mon-Sat 10:00-17:00' },
  });
  for (let day = 1; day <= 6; day++) // Sunday = weekly off
    await prisma.doctorAvailability.upsert({
      where: { doctorId_dayOfWeek_startTime: { doctorId: d.id, dayOfWeek: day, startTime: '10:00' } },
      update: {}, create: { doctorId: d.id, dayOfWeek: day, startTime: '10:00', endTime: '17:00', slotDurationMinutes: 30 },
    });
}
for (const [email, name, phone] of patients) {
  const u = await user(email, name, phone, 'PATIENT', 'patient123');
  await prisma.patient.upsert({ where: { userId: u.id }, update: {}, create: { userId: u.id, age: 30, gender: 'Female', bloodGroup: 'B+' } });
}
for (const [name, category, price, stock, off] of medicines) {
  if (!(await prisma.medicine.findFirst({ where: { name } })))
    await prisma.medicine.create({ data: { name, category, price, stock, expiryDate: addDays(off), description: `${name} (demo)` } });
}
for (const [name, price, h] of labs)
  await prisma.labTest.upsert({ where: { name }, update: {}, create: { name, price, turnaroundHours: h } });

// ---- Sample clinical data (idempotent: skipped when already seeded) ----
const pick = (dow, dir) => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() + dir * (dir < 0 ? 1 : 2)); while (d.getUTCDay() !== dow) d.setUTCDate(d.getUTCDate() + dir); return d; };
if (!(await prisma.appointment.count({ where: { reason: { startsWith: '[seed]' } } }))) {
  const P = await Promise.all(patients.map(([e]) => prisma.patient.findFirst({ where: { user: { email: e } } })));
  const D = await Promise.all(doctors.map(([e]) => prisma.doctor.findFirst({ where: { user: { email: e } } })));
  const mk = (pi, di, date, slotTime, status, reason = 'Checkup') => prisma.appointment.create({ data: { patientId: P[pi].id, doctorId: D[di].id, appointmentDate: date, slotTime, status, reason: `[seed] ${reason}` } });
  const done = [];
  for (let i = 0; i < 6; i++) { const date = pick(1 + i, -1); done.push(await mk(i % 5, i, date, '10:00', 'COMPLETED', 'Routine consultation')); done.push(await mk((i + 1) % 5, i, date, '10:30', 'COMPLETED', 'Follow-up')); }
  const today = new Date(); today.setUTCHours(0, 0, 0, 0); // today's queue for the demo doctor
  await mk(0, 0, today, '11:00', 'CONFIRMED', 'Chest pain since 2 days'); await mk(2, 0, today, '11:30', 'CONFIRMED', 'BP review'); await mk(3, 0, today, '12:00', 'CONFIRMED', 'Follow-up')
  await mk(0, 0, pick(3, 1), '14:00', 'CONFIRMED'); await mk(1, 0, pick(4, 1), '14:00', 'CONFIRMED'); await mk(2, 3, pick(3, 1), '14:00', 'CONFIRMED');
  await mk(4, 1, pick(4, 1), '11:00', 'CANCELLED'); await mk(3, 4, pick(5, -1), '15:00', 'NO_SHOW');
  const meds = await prisma.medicine.findMany({ where: { name: { in: ['Paracetamol 500mg', 'Atorvastatin 10mg', 'Cetirizine 10mg', 'Vitamin D3 60K'] } }, orderBy: { name: 'asc' } });
  for (let i = 0; i < 3; i++) {
    const a = done[i * 2];
    await prisma.prescription.create({ data: { appointmentId: a.id, doctorId: a.doctorId, patientId: a.patientId, advice: 'Rest, stay hydrated, follow up in 2 weeks.', notes: 'Demo prescription',
      items: { create: meds.slice(i, i + 2).map((m) => ({ medicineId: m.id, dose: '1 tablet', frequency: 'Twice daily', duration: '5 days', quantity: 10 })) } } });
  }
  const comments = ['Very attentive and explained everything clearly.', 'Helpful consultation, short waiting time.'];
  for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) { const a = done[i * 2 + k]; await prisma.review.create({ data: { doctorId: a.doctorId, patientId: a.patientId, rating: 5 - k, comment: comments[k] } }); }
  const lt = await prisma.labTest.findMany({ orderBy: { name: 'asc' }, take: 2 });
  await prisma.labBooking.create({ data: { patientId: P[0].id, labTestId: lt[0].id, bookingDate: pick(2, 1), status: 'BOOKED' } });
  await prisma.labBooking.create({ data: { patientId: P[1].id, labTestId: lt[1].id, bookingDate: pick(3, 1), status: 'SAMPLE_COLLECTED' } });
  for (const d of D) { const { _avg } = await prisma.review.aggregate({ where: { doctorId: d.id }, _avg: { rating: true } }); await prisma.doctor.update({ where: { id: d.id }, data: { rating: _avg.rating ?? 0 } }); }
}
console.log('Seed complete (idempotent). Demo accounts only — change before production.');
await prisma.$disconnect();
