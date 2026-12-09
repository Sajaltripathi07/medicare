// Idempotent DB-level rules Prisma cannot express. Runs automatically at the start of `npm run db:seed`,
// or on its own with `npm run db:constraints`. Uses the DIRECT (unpooled) Neon connection.
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { pathToFileURL } from 'node:url';

const chk = (table, name, expr) => `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='${name}') THEN ALTER TABLE "${table}" ADD CONSTRAINT "${name}" CHECK (${expr}); END IF; END $$`;
export const STATEMENTS = [
  `CREATE UNIQUE INDEX IF NOT EXISTS "appointment_active_slot_uq" ON "Appointment" ("doctorId","appointmentDate","slotTime") WHERE "status" IN ('CONFIRMED','COMPLETED')`,
  chk('Medicine', 'medicine_stock_nonneg', '"stock" >= 0'),
  chk('Medicine', 'medicine_price_nonneg', '"price" >= 0'),
  chk('OrderItem', 'orderitem_qty_pos', '"quantity" > 0'),
  chk('Review', 'review_rating_range', '"rating" BETWEEN 1 AND 5'),
  chk('DoctorAvailability', 'avail_dow_range', '"dayOfWeek" BETWEEN 0 AND 6'),
];
export async function applyConstraints() {
  const db = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL || process.env.DATABASE_URL });
  try { for (const sql of STATEMENTS) await db.$executeRawUnsafe(sql); console.log('DB constraints applied'); } finally { await db.$disconnect(); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await applyConstraints();
