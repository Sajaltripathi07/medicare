# MediCare — Smart Hospital & Pharmacy Management System

Patients book doctors, doctors write prescriptions, pharmacists manage stock, and admins see the hospital on a live dashboard. Everything is real: React → Express REST API → PostgreSQL.

## Tech choices

| Layer    | Choice                                                                                | Version                            |
| -------- | ------------------------------------------------------------------------------------- | ---------------------------------- |
| Frontend | React + Vite + Tailwind CSS + React Router + Axios + React Hook Form + Zod + Recharts | React 18.3, Vite 5.4, Tailwind 3.4 |
| Backend  | Node.js + Express + Prisma ORM + JWT + bcryptjs + Zod                                 | Node 20+, Express 4, Prisma 6.19   |
| Database | PostgreSQL (hosted on Neon)                                                           | PostgreSQL 15+                     |

## Screenshots

| Login                                  | Patient dashboard                           | Booking                                   |
| -------------------------------------- | ------------------------------------------- | ----------------------------------------- |
| ![](docs/screenshots/login.png)        | ![](docs/screenshots/patient-dashboard.png) |
| Doctor queue & prescription            | Pharmacy                                    | Admin dashboard                           |
| ![](docs/screenshots/doctor-queue.png) | ![](docs/screenshots/pharmacy.png)          | ![](docs/screenshots/admin-dashboard.png) |

## Folder structure

```
medicare/
├── frontend/   React app (src/pages, components, context, api)
├── backend/    Express API (src/routes, services, middleware, validators), prisma/ (schema, seed), tests/
├── database/   medicare_dump.sql (full schema + data), schema.sql
├── docs/       API_DOCUMENTATION.md, DATABASE_DESIGN.md (ER diagram), TESTING.md, screenshots/
└── README.md
```

## Demo logins (development only — change before any real deployment)

| Role       | Email              | Password   |
| ---------- | ------------------ | ---------- |
| Admin      | admin@medicare.in  | admin123   |
| Doctor     | dr.rao@medicare.in | doctor123  |
| Patient    | priya@medicare.in  | patient123 |
| Pharmacist | pharma@medicare.in | pharma123  |

Public registration creates **patients only**. Doctors, pharmacists and admins come from the seed, or an admin creates doctors under Users → Add doctor.

## Database dump

- File: `database/medicare_dump.sql` (schema + data, created with `pg_dump --no-owner --no-privileges` from the direct connection).
- Regenerate: `pg_dump "<DIRECT_CONNECTION_STRING>" --no-owner --no-privileges -f database/medicare_dump.sql`
- Restore: see Setup, Option A.
- Use the **direct** connection for dump/restore and migrations, never the pooled one.

## Features

- Role-based login (JWT), backend 401/403 checks, role-specific dashboards and menus
- Doctor search (name / specialization / symptom), filters, sort, pagination, next free slot, profile with reviews
- Live slot generation, booking, cancel, reschedule; doctor queue with Complete / No-show
- Double-booking protection: service check + transaction + DB partial unique index (HTTP 409); no overlapping appointments across doctors
- Prescriptions linked to a completed visit (create, edit, print/PDF), ordering from a prescription
- Pharmacy: inventory CRUD, low-stock (<10) and expiry warnings, cart, atomic checkout, order fulfil/cancel with one-time stock restore
- Lab tests: book, status flow Booked → Sample Collected → Report Ready, downloadable simulated report, doctor can order
- Admin: KPIs, 7-day appointment bar chart, specialization donut, revenue trend, tables, user/doctor management, CSV export
- Profile and password change, toasts, loading / empty / error states

## Business rules and edge cases

- Two patients booking one slot at the same moment: one succeeds, the other gets 409 "Slot already booked".
- Past dates, weekly off days and out-of-hours slots are rejected by the backend.
- A deactivated doctor disappears from search and cannot be booked; existing appointments stay in history.
- Medicines are deactivated (soft-deleted), so old prescriptions and orders remain intact. Users are deactivated, never deleted, so appointment history is preserved.
- Checkout reads prices from the DB, never from the client; stock cannot go negative; expired or out-of-stock items are refused; cancelling an order restores stock exactly once.
- Patients see only their own appointments, prescriptions, orders and lab bookings; doctors only their own.
- Revenue = fees of completed appointments + totals of non-cancelled orders.

## Tests

`cd backend && npm test` (integration tests against the seeded database, see docs/TESTING.md).

## Known limitations

- Native date input cannot grey out individual weekdays; the slot list shows "no slots" for off days.
- Lab and inventory lists are paginated by the API (default 50) without a pager in the UI.
- No real password reset or email/SMS; payments and lab integration are simulated.
- No Postman collection (see docs/API_DOCUMENTATION.md); basic helmet and login rate limiting only; not security-reviewed, so not production-ready.
