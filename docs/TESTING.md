# Testing
Integration tests (Vitest + Supertest) run against the real Neon database, so they need a migrated and seeded DB:
1. Configure `backend/.env`, run migrations (see README), then `npm run db:seed`.
2. `cd backend && npm test`. Tests are skipped automatically when `DATABASE_URL`/`JWT_SECRET` are missing.

Covered (tests/api.test.js, business.test.js, extra.test.js, audit.test.js):
- Auth: register, duplicate email (409), wrong password (401), no token (401), wrong role (403).
- Booking: success; same slot rejected (409 "Slot already booked"); two simultaneous requests (one 201, one 409); past date, weekly off day, outside timings (400); other patient cannot cancel; other doctor cannot update status.
- Prescriptions: completed appointment cannot be cancelled; create once (201 then 409); other doctor 404; other patient 404.
- Pharmacy: over-order rejected with stock unchanged; stock decremented and total computed by server; cancel restores stock once; expired medicine rejected.

- Also: overlapping appointment with another doctor (409), pagination meta on every list, server-side queue filter, doctor search by symptom/specialization with next slot, prescription edit ownership, lab report PDF access rules.

Not yet covered: lab status transitions, review eligibility, reschedule, profile/password, dashboard values, frontend tests.
Tests create temporary records and clean most of them up; run against a development database, not production.
