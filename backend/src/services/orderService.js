import { Prisma } from '@prisma/client';
import { prisma } from '../config/db.js';
import { HttpError } from '../utils/errors.js';
import { pageOf } from '../utils/paginate.js';

const todayUTC = () => new Date(new Date().toISOString().slice(0, 10));

export async function checkout(patientId, { items, prescriptionId }) {
  const merged = new Map(); // merge duplicate lines
  for (const i of items) merged.set(i.medicineId, (merged.get(i.medicineId) || 0) + i.quantity);
  if (prescriptionId) {
    const rx = await prisma.prescription.findUnique({ where: { id: prescriptionId } });
    if (!rx || rx.patientId !== patientId) throw new HttpError(404, 'Prescription not found');
  }
  return prisma.$transaction(async (tx) => {
    let total = new Prisma.Decimal(0);
    const lines = [];
    for (const [medicineId, quantity] of merged) {
      const m = await tx.medicine.findUnique({ where: { id: medicineId } }); // price always from DB
      if (!m || !m.isActive) throw new HttpError(400, 'Medicine not available');
      if (m.expiryDate < todayUTC()) throw new HttpError(400, `${m.name} has expired`);
      if (m.stock === 0) throw new HttpError(409, `${m.name} is out of stock`);
      // Concurrency-safe: the decrement only succeeds if enough stock remains at write time.
      const r = await tx.medicine.updateMany({ where: { id: medicineId, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } });
      if (!r.count) {
        const cur = await tx.medicine.findUnique({ where: { id: medicineId }, select: { stock: true } });
        throw new HttpError(409, `Only ${cur.stock} units left in stock for ${m.name}.`);
      }
      total = total.plus(m.price.mul(quantity));
      lines.push({ medicineId, quantity, price: m.price });
    }
    return tx.order.create({
      data: { patientId, prescriptionId: prescriptionId ?? null, totalAmount: total, items: { create: lines } },
      include: { items: true },
    });
  }); // any throw above rolls back every earlier decrement
}

export async function fulfilOrder(id) {
  const r = await prisma.order.updateMany({ where: { id, status: 'PENDING' }, data: { status: 'DELIVERED' } });
  if (!r.count) throw new HttpError(400, 'Order not found or not pending');
  return prisma.order.findUnique({ where: { id } });
}

export async function cancelOrder(user, id) {
  return prisma.$transaction(async (tx) => {
    const o = await tx.order.findUnique({ where: { id }, include: { items: true } });
    if (!o || (user.role === 'PATIENT' && o.patientId !== user.patient?.id)) throw new HttpError(404, 'Order not found');
    // Status flips PENDING->CANCELLED exactly once, so stock can only be restored once.
    const r = await tx.order.updateMany({ where: { id, status: 'PENDING' }, data: { status: 'CANCELLED' } });
    if (!r.count) throw new HttpError(400, `Cannot cancel a ${o.status.toLowerCase()} order`);
    for (const it of o.items) await tx.medicine.update({ where: { id: it.medicineId }, data: { stock: { increment: it.quantity } } });
    return tx.order.findUnique({ where: { id } });
  });
}

export async function listOrders(user, query = {}) {
  const where = { ...(user.role === 'PATIENT' && { patientId: user.patient.id }), ...(['PENDING', 'DELIVERED', 'CANCELLED'].includes(query.status) && { status: query.status }) };
  const pg = pageOf(query);
  const [data, total] = await Promise.all([
    prisma.order.findMany({ where, orderBy: { createdAt: 'desc' }, skip: pg.skip, take: pg.take, include: { items: { include: { medicine: { select: { name: true } } } }, patient: { include: { user: { select: { name: true } } } } } }),
    prisma.order.count({ where })]);
  return { data, meta: { page: pg.page, pageSize: pg.pageSize, total } };
}

export async function searchMedicines({ q, category, page = 1 }) {
  const where = { isActive: true, ...(q && { name: { contains: q, mode: 'insensitive' } }), ...(category && { category }) };
  const take = 10, skip = (Math.max(1, +page) - 1) * take;
  const [data, total] = await Promise.all([prisma.medicine.findMany({ where, orderBy: { name: 'asc' }, take, skip }), prisma.medicine.count({ where })]);
  return { data, total, page: +page, pageSize: take };
}
