# API (base `/api/v1`, JSON `{success, data|message}`; Bearer JWT except health/register/login)
Health: GET /health, /health/db
Auth: POST /auth/register, /auth/login; GET /auth/me
Users: PATCH /users/me; POST /users/me/password
Pagination: list endpoints accept `page`/`pageSize` and return `{data, meta:{page,pageSize,total}}`.
Doctors: GET /doctors?q(name|specialization|symptom)&specialization&symptom&minRating&maxFee&minExperience&available=today|tomorrow (a real free slot must exist)&sort=rating|fee|experience&page (each doctor includes `nextSlot`); GET /doctors/specializations; GET /doctors/:id; GET /doctors/:id/slots?date; PATCH /doctors/me (DOCTOR)
Admin: POST /admin/doctors; PATCH /admin/doctors/:id; PATCH /admin/users/:id/active; PUT /doctor-availability/:doctorId
Appointments: POST /appointments (rejects overlapping active appointments, any doctor); GET /appointments?when=today|future|upcoming|past (admin also: q=patient, doctor=name, doctorId, status, date); PATCH /appointments/:id/{cancel|reschedule|status}
Prescriptions: POST /prescriptions (DOCTOR); PUT /prescriptions/:id (owner doctor); GET /prescriptions?page; GET /prescriptions/:id
Medicines: GET /medicines?q&category&page; GET /medicines/inventory?filter=low|expired; POST/PATCH /medicines (PHARMACIST, ADMIN)
Orders: POST /orders; GET /orders; PATCH /orders/:id/{fulfil|cancel}
Labs: GET /lab-tests; POST /lab-bookings; POST /lab-bookings/order (DOCTOR); GET /lab-bookings; GET /lab-bookings/:id/report (PDF, owner/doctor/admin, REPORT_READY only); PATCH /lab-bookings/:id (ADMIN)
Reviews: POST /reviews. Dashboard: GET /dashboard (per role).
Revenue definition: fees of COMPLETED appointments + totals of non-CANCELLED orders.
