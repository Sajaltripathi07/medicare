# Database design (PostgreSQL on Neon, via Prisma 6)
Source of truth: `backend/prisma/schema.prisma`. Extra constraints Prisma cannot express are applied idempotently by `backend/prisma/constraints.js` (runs at the start of `npm run db:seed`, or `npm run db:constraints`).

## Entities
User 1-0..1 Doctor / Patient. Doctor 1-N DoctorAvailability, Appointment, Review. Patient 1-N Appointment, Order, LabBooking, Review.
Appointment 1-0..1 Prescription 1-N PrescriptionItem N-1 Medicine. Order 1-N OrderItem N-1 Medicine (OrderItem.price = price at purchase). LabTest 1-N LabBooking.

## Integrity rules
- Money: `Decimal(10,2)`. Ratings: `Decimal(3,2)` on Doctor, integer 1-5 (CHECK) on Review.
- Double-booking: partial unique index on `(doctorId, appointmentDate, slotTime)` where status IN (CONFIRMED, COMPLETED), so cancelled/no-show slots can be rebooked. The service also checks first and maps unique violations to HTTP 409.
- Stock: CHECK `stock >= 0`; decrements use a conditional `UPDATE ... WHERE stock >= qty` inside a transaction.
- Prescription: `appointmentId` is unique (one per visit).
- History is kept: foreign keys to User/Doctor/Patient/Medicine are RESTRICT; accounts and medicines are deactivated (`isActive`), never deleted.
- Weekly off days = days with no active DoctorAvailability row.
- Indexes on common filters (doctor+date, patient+date, specialization, order status, medicine name/category).

## Business definitions
Revenue (admin dashboard) = consultation fees of COMPLETED appointments + totals of orders whose status is not CANCELLED.

## ER diagram
```mermaid
erDiagram
  User ||--o| Doctor : has
  User ||--o| Patient : has
  Doctor ||--o{ DoctorAvailability : sets
  Doctor ||--o{ Appointment : receives
  Patient ||--o{ Appointment : books
  Appointment ||--o| Prescription : produces
  Prescription ||--o{ PrescriptionItem : contains
  Medicine ||--o{ PrescriptionItem : "prescribed in"
  Patient ||--o{ Order : places
  Prescription ||--o{ Order : "optionally for"
  Order ||--o{ OrderItem : contains
  Medicine ||--o{ OrderItem : "sold as"
  LabTest ||--o{ LabBooking : "booked as"
  Patient ||--o{ LabBooking : books
  Doctor ||--o{ Review : "rated by"
  Patient ||--o{ Review : writes
```
