--
-- PostgreSQL database dump
--

\restrict oUgjFygjVZUj0VtjepxIUfRIuLMlBqKW5bfy8Xb436owUq1UMhRslErnbaf8a3p

-- Dumped from database version 18.7 (1a43115)
-- Dumped by pg_dump version 18.7

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: AppointmentStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."AppointmentStatus" AS ENUM (
    'CONFIRMED',
    'COMPLETED',
    'CANCELLED',
    'NO_SHOW'
);


--
-- Name: LabStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."LabStatus" AS ENUM (
    'BOOKED',
    'SAMPLE_COLLECTED',
    'REPORT_READY'
);


--
-- Name: OrderStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."OrderStatus" AS ENUM (
    'PENDING',
    'DELIVERED',
    'CANCELLED'
);


--
-- Name: Role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Role" AS ENUM (
    'ADMIN',
    'DOCTOR',
    'PATIENT',
    'PHARMACIST'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: Appointment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Appointment" (
    id text NOT NULL,
    "patientId" text NOT NULL,
    "doctorId" text NOT NULL,
    "appointmentDate" date NOT NULL,
    "slotTime" text NOT NULL,
    reason text,
    status public."AppointmentStatus" DEFAULT 'CONFIRMED'::public."AppointmentStatus" NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: Doctor; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Doctor" (
    id text NOT NULL,
    "userId" text NOT NULL,
    specialization text NOT NULL,
    qualifications text NOT NULL,
    "experienceYears" integer NOT NULL,
    "consultationFee" numeric(10,2) NOT NULL,
    rating numeric(3,2) DEFAULT 0 NOT NULL,
    bio text,
    timings text,
    "isAvailable" boolean DEFAULT true NOT NULL
);


--
-- Name: DoctorAvailability; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."DoctorAvailability" (
    id text NOT NULL,
    "doctorId" text NOT NULL,
    "dayOfWeek" integer NOT NULL,
    "startTime" text NOT NULL,
    "endTime" text NOT NULL,
    "slotDurationMinutes" integer DEFAULT 30 NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    CONSTRAINT avail_dow_range CHECK ((("dayOfWeek" >= 0) AND ("dayOfWeek" <= 6)))
);


--
-- Name: LabBooking; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."LabBooking" (
    id text NOT NULL,
    "patientId" text NOT NULL,
    "labTestId" text NOT NULL,
    "bookingDate" date NOT NULL,
    status public."LabStatus" DEFAULT 'BOOKED'::public."LabStatus" NOT NULL,
    "reportUrl" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: LabTest; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."LabTest" (
    id text NOT NULL,
    name text NOT NULL,
    description text,
    price numeric(10,2) NOT NULL,
    "turnaroundHours" integer NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL
);


--
-- Name: Medicine; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Medicine" (
    id text NOT NULL,
    name text NOT NULL,
    category text NOT NULL,
    description text,
    price numeric(10,2) NOT NULL,
    stock integer DEFAULT 0 NOT NULL,
    "expiryDate" date NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    CONSTRAINT medicine_price_nonneg CHECK ((price >= (0)::numeric)),
    CONSTRAINT medicine_stock_nonneg CHECK ((stock >= 0))
);


--
-- Name: Order; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Order" (
    id text NOT NULL,
    "patientId" text NOT NULL,
    "prescriptionId" text,
    "totalAmount" numeric(10,2) NOT NULL,
    status public."OrderStatus" DEFAULT 'PENDING'::public."OrderStatus" NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: OrderItem; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."OrderItem" (
    id text NOT NULL,
    "orderId" text NOT NULL,
    "medicineId" text NOT NULL,
    quantity integer NOT NULL,
    price numeric(10,2) NOT NULL,
    CONSTRAINT orderitem_qty_pos CHECK ((quantity > 0))
);


--
-- Name: Patient; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Patient" (
    id text NOT NULL,
    "userId" text NOT NULL,
    age integer,
    gender text,
    "bloodGroup" text,
    address text,
    allergies text,
    "emergencyContact" text
);


--
-- Name: Prescription; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Prescription" (
    id text NOT NULL,
    "appointmentId" text NOT NULL,
    "doctorId" text NOT NULL,
    "patientId" text NOT NULL,
    notes text,
    advice text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: PrescriptionItem; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."PrescriptionItem" (
    id text NOT NULL,
    "prescriptionId" text NOT NULL,
    "medicineId" text NOT NULL,
    dose text NOT NULL,
    frequency text NOT NULL,
    duration text NOT NULL,
    quantity integer NOT NULL
);


--
-- Name: Review; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Review" (
    id text NOT NULL,
    "doctorId" text NOT NULL,
    "patientId" text NOT NULL,
    rating integer NOT NULL,
    comment text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT review_rating_range CHECK (((rating >= 1) AND (rating <= 5)))
);


--
-- Name: User; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."User" (
    id text NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    "passwordHash" text NOT NULL,
    phone text NOT NULL,
    role public."Role" NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Data for Name: Appointment; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Appointment" (id, "patientId", "doctorId", "appointmentDate", "slotTime", reason, status, "createdAt", "updatedAt") FROM stdin;
87d9f636-3ce6-4f3e-98db-d00db0392077	abeb13b1-1c29-4a5a-b89a-346a602d21b8	df5505c9-0e30-4863-b0e3-aeaf6e8ae113	2026-12-07	10:00	[seed] Routine consultation	COMPLETED	2026-12-08 13:16:04.443	2026-12-08 13:16:04.443
65f70caf-fd2f-4da5-bc26-539e345100b4	800ac66b-dd54-4e61-b548-ae9c87d22510	df5505c9-0e30-4863-b0e3-aeaf6e8ae113	2026-12-07	10:30	[seed] Follow-up	COMPLETED	2026-12-08 13:16:04.835	2026-12-08 13:16:04.835
5efe596c-a41d-4218-a985-70eb2234c363	800ac66b-dd54-4e61-b548-ae9c87d22510	f27aefde-7417-4917-9179-108a218f513a	2026-12-01	10:00	[seed] Routine consultation	COMPLETED	2026-12-08 13:16:05.071	2026-12-08 13:16:05.071
b21bc7e0-deda-4be4-856c-4fc98bc6d8f1	6e37b1b1-eae8-4dd3-a055-d17fbd0b5638	f27aefde-7417-4917-9179-108a218f513a	2026-12-01	10:30	[seed] Follow-up	COMPLETED	2026-12-08 13:16:05.274	2026-12-08 13:16:05.274
895b002d-6394-44ba-bdf1-0065413fb8b9	6e37b1b1-eae8-4dd3-a055-d17fbd0b5638	7b58ffe9-1e44-464e-9522-4a8b09275001	2026-12-02	10:00	[seed] Routine consultation	COMPLETED	2026-12-08 13:16:05.374	2026-12-08 13:16:05.374
9186c7af-6ae8-43e3-a76b-84084bdbc8db	c2650abf-c8a5-40ab-aed8-07fe27f385e3	7b58ffe9-1e44-464e-9522-4a8b09275001	2026-12-02	10:30	[seed] Follow-up	COMPLETED	2026-12-08 13:16:05.524	2026-12-08 13:16:05.524
09b59655-3e91-4ef4-ab94-e117321123ee	c2650abf-c8a5-40ab-aed8-07fe27f385e3	c8c94579-c8cb-42f2-9e2c-04c8d5f03eb7	2026-12-03	10:00	[seed] Routine consultation	COMPLETED	2026-12-08 13:16:05.618	2026-12-08 13:16:05.618
09070200-0941-431a-b0ee-b4c14e07ff9b	02c47bee-30ec-4a5d-9e29-f96b4c7a04bb	c8c94579-c8cb-42f2-9e2c-04c8d5f03eb7	2026-12-03	10:30	[seed] Follow-up	COMPLETED	2026-12-08 13:16:05.743	2026-12-08 13:16:05.743
3d021ddf-d358-4c58-aa43-4014af8ff457	02c47bee-30ec-4a5d-9e29-f96b4c7a04bb	5e939352-dee3-434e-8787-d81e83bd168b	2026-12-04	10:00	[seed] Routine consultation	COMPLETED	2026-12-08 13:16:05.852	2026-12-08 13:16:05.852
0c906704-f944-4ce5-8065-ad268ec95e9e	abeb13b1-1c29-4a5a-b89a-346a602d21b8	5e939352-dee3-434e-8787-d81e83bd168b	2026-12-04	10:30	[seed] Follow-up	COMPLETED	2026-12-08 13:16:05.945	2026-12-08 13:16:05.945
48312369-fea0-4441-970e-038a1dce05d5	abeb13b1-1c29-4a5a-b89a-346a602d21b8	df5505c9-0e30-4863-b0e3-aeaf6e8ae113	2026-12-16	14:00	[seed] Checkup	CONFIRMED	2026-12-08 13:16:06.039	2026-12-08 13:16:06.039
3c751c1f-e886-4c17-b906-c8180978e956	800ac66b-dd54-4e61-b548-ae9c87d22510	df5505c9-0e30-4863-b0e3-aeaf6e8ae113	2026-12-10	14:00	[seed] Checkup	CONFIRMED	2026-12-08 13:16:06.132	2026-12-08 13:16:06.132
3f9183d8-961a-49d2-8d44-3c13f79b60af	6e37b1b1-eae8-4dd3-a055-d17fbd0b5638	c8c94579-c8cb-42f2-9e2c-04c8d5f03eb7	2026-12-16	14:00	[seed] Checkup	CONFIRMED	2026-12-08 13:16:06.226	2026-12-08 13:16:06.226
960d1d1e-9e49-4133-924b-14599805eed5	02c47bee-30ec-4a5d-9e29-f96b4c7a04bb	f27aefde-7417-4917-9179-108a218f513a	2026-12-10	11:00	[seed] Checkup	CANCELLED	2026-12-08 13:16:06.319	2026-12-08 13:16:06.319
e3f17a6f-a989-467c-b52b-87ff486a1211	c2650abf-c8a5-40ab-aed8-07fe27f385e3	5e939352-dee3-434e-8787-d81e83bd168b	2026-12-04	15:00	[seed] Checkup	NO_SHOW	2026-12-08 13:16:06.414	2026-12-08 13:16:06.414
\.


--
-- Data for Name: Doctor; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Doctor" (id, "userId", specialization, qualifications, "experienceYears", "consultationFee", rating, bio, timings, "isAvailable") FROM stdin;
df5505c9-0e30-4863-b0e3-aeaf6e8ae113	d8bcd7d4-b930-4f32-a70a-f159c479fbb7	Cardiologist	MBBS, MD, DM (Cardiology)	15	900.00	4.50	Dr. Suresh Rao is an experienced Cardiologist.	Mon-Sat 10:00-17:00	t
f27aefde-7417-4917-9179-108a218f513a	be2d266b-5912-417a-af45-35d1b56b49e6	Dermatologist	MBBS, MD (Dermatology)	9	600.00	4.50	Dr. Anita Mehta is an experienced Dermatologist.	Mon-Sat 10:00-17:00	t
7b58ffe9-1e44-464e-9522-4a8b09275001	e97a24b7-dea7-4bcf-8c6c-7d68eb7bd09c	Neurologist	MBBS, DM (Neurology)	12	1000.00	4.50	Dr. Karthik Iyer is an experienced Neurologist.	Mon-Sat 10:00-17:00	t
c8c94579-c8cb-42f2-9e2c-04c8d5f03eb7	cae2ef55-fba2-40f4-8f1d-5bbbfe475dfc	Pediatrician	MBBS, DCH	8	500.00	4.50	Dr. Farah Khan is an experienced Pediatrician.	Mon-Sat 10:00-17:00	t
5e939352-dee3-434e-8787-d81e83bd168b	c6f06100-970b-4ee1-9bba-341091e2cde5	Orthopedic	MBBS, MS (Ortho)	14	800.00	4.50	Dr. Harpreet Singh is an experienced Orthopedic.	Mon-Sat 10:00-17:00	t
a5796939-2ff4-46b0-9ca4-4a41f09728c4	a968878b-210d-4c52-9693-902fe85f3d2e	General Physician	MBBS, MD (Medicine)	7	500.00	4.50	Dr. Kavya Shah is an experienced General Physician.	Mon-Sat 10:00-17:00	t
\.


--
-- Data for Name: DoctorAvailability; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."DoctorAvailability" (id, "doctorId", "dayOfWeek", "startTime", "endTime", "slotDurationMinutes", "isActive") FROM stdin;
6bb97b52-eb52-4f50-8f2e-2fda920b561b	df5505c9-0e30-4863-b0e3-aeaf6e8ae113	1	10:00	17:00	30	t
639e7ff1-062e-4787-b6c6-fa1dfadfc099	df5505c9-0e30-4863-b0e3-aeaf6e8ae113	2	10:00	17:00	30	t
0437e7bf-a08a-4aed-b322-381feaae2027	df5505c9-0e30-4863-b0e3-aeaf6e8ae113	3	10:00	17:00	30	t
2fba0c1c-afb5-4e6f-a3c2-ff17b25ee74a	df5505c9-0e30-4863-b0e3-aeaf6e8ae113	4	10:00	17:00	30	t
dd0504e3-26e2-4bd5-b879-8df553304764	df5505c9-0e30-4863-b0e3-aeaf6e8ae113	5	10:00	17:00	30	t
7a1672e6-93cf-4c94-97c1-ecd6bcbfdc98	df5505c9-0e30-4863-b0e3-aeaf6e8ae113	6	10:00	17:00	30	t
5cbe7d37-9693-41ee-9618-f28792bb90e0	f27aefde-7417-4917-9179-108a218f513a	1	10:00	17:00	30	t
95716d4d-6977-4144-936d-a81bacaaca05	f27aefde-7417-4917-9179-108a218f513a	2	10:00	17:00	30	t
126bf744-1a0a-4dd1-9b64-506a34d11426	f27aefde-7417-4917-9179-108a218f513a	3	10:00	17:00	30	t
2bca1dd8-f7d9-448d-a9ec-743e95badebc	f27aefde-7417-4917-9179-108a218f513a	4	10:00	17:00	30	t
d3003764-9ea3-4fc7-92bc-aa8ad30f5219	f27aefde-7417-4917-9179-108a218f513a	5	10:00	17:00	30	t
0bef21a5-1a40-4ece-bc04-9c6ff9d3519c	f27aefde-7417-4917-9179-108a218f513a	6	10:00	17:00	30	t
b541f8b0-f1b5-4f40-aa3f-2dd558459b30	7b58ffe9-1e44-464e-9522-4a8b09275001	1	10:00	17:00	30	t
30e2825f-8e10-401a-a8ce-ad3841707c12	7b58ffe9-1e44-464e-9522-4a8b09275001	2	10:00	17:00	30	t
6bc34bb1-8769-4a47-9179-7cb17389459a	7b58ffe9-1e44-464e-9522-4a8b09275001	3	10:00	17:00	30	t
bdda934f-3b1a-4113-8fec-efa9fdf32743	7b58ffe9-1e44-464e-9522-4a8b09275001	4	10:00	17:00	30	t
33a765f2-5684-4439-9e07-21663c95fc5d	7b58ffe9-1e44-464e-9522-4a8b09275001	5	10:00	17:00	30	t
712d18c8-270e-4d5d-b58e-fa97081c4a7e	7b58ffe9-1e44-464e-9522-4a8b09275001	6	10:00	17:00	30	t
08e75815-a32c-4344-8fd5-dae902d37694	c8c94579-c8cb-42f2-9e2c-04c8d5f03eb7	1	10:00	17:00	30	t
81ef3e45-b928-4617-915a-ba0e53cae019	c8c94579-c8cb-42f2-9e2c-04c8d5f03eb7	2	10:00	17:00	30	t
4f95006e-d224-407b-8d98-0a7b92fc774b	c8c94579-c8cb-42f2-9e2c-04c8d5f03eb7	3	10:00	17:00	30	t
7a2d0b5f-efd2-4b44-a190-da96131b95ed	c8c94579-c8cb-42f2-9e2c-04c8d5f03eb7	4	10:00	17:00	30	t
79ad8c0b-cf07-443f-b7ea-aae0ad0d4d73	c8c94579-c8cb-42f2-9e2c-04c8d5f03eb7	5	10:00	17:00	30	t
d78a2a8c-0e28-4bb5-8203-8c9816c7f9ee	c8c94579-c8cb-42f2-9e2c-04c8d5f03eb7	6	10:00	17:00	30	t
60d5afea-cca3-482f-a48b-1cd6d38f06ed	5e939352-dee3-434e-8787-d81e83bd168b	1	10:00	17:00	30	t
17487726-a54b-4bfd-9489-c177c1fbf1c1	5e939352-dee3-434e-8787-d81e83bd168b	2	10:00	17:00	30	t
e731f826-b7a8-4cdd-a5f5-9548632ecb38	5e939352-dee3-434e-8787-d81e83bd168b	3	10:00	17:00	30	t
ec37e56c-daf1-4023-b99b-bc8e868bc03b	5e939352-dee3-434e-8787-d81e83bd168b	4	10:00	17:00	30	t
89b21253-7582-411d-bad5-2ba43d466e3b	5e939352-dee3-434e-8787-d81e83bd168b	5	10:00	17:00	30	t
2e9f7c0f-a6a2-4606-a269-3e2e5daf0fec	5e939352-dee3-434e-8787-d81e83bd168b	6	10:00	17:00	30	t
9a20c224-b2b7-4454-a965-fd27e6f060f6	a5796939-2ff4-46b0-9ca4-4a41f09728c4	1	10:00	17:00	30	t
b8d307b8-0166-4493-b564-dfd41492860a	a5796939-2ff4-46b0-9ca4-4a41f09728c4	2	10:00	17:00	30	t
6fdca411-43c1-4d9f-9c33-89f6a71e42ee	a5796939-2ff4-46b0-9ca4-4a41f09728c4	3	10:00	17:00	30	t
35c160a6-efcd-4067-96f2-05a9b1b940da	a5796939-2ff4-46b0-9ca4-4a41f09728c4	4	10:00	17:00	30	t
c351744d-af03-4e9b-bcb9-52497e804597	a5796939-2ff4-46b0-9ca4-4a41f09728c4	5	10:00	17:00	30	t
34115471-e7bd-41e6-bece-75416fc00648	a5796939-2ff4-46b0-9ca4-4a41f09728c4	6	10:00	17:00	30	t
\.


--
-- Data for Name: LabBooking; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."LabBooking" (id, "patientId", "labTestId", "bookingDate", status, "reportUrl", "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: LabTest; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."LabTest" (id, name, description, price, "turnaroundHours", "isActive") FROM stdin;
f25d4575-830d-400f-8a95-040b2ed1d20b	CBC	\N	350.00	12	t
9c2602b1-ecf7-420c-ad3e-a2fa9a8189b7	Lipid Profile	\N	600.00	24	t
5c5f88a5-b147-4c8f-801e-56dbb16ca614	HbA1c	\N	500.00	24	t
ba8e6b08-4701-44de-8066-dd4d87b590ef	LFT	\N	700.00	24	t
20bb74bb-3cea-4656-aacc-8ffc721f64d3	Thyroid Profile	\N	650.00	24	t
f33b4f99-9415-4c63-a425-1cac7e810eb0	Vitamin D	\N	1100.00	48	t
\.


--
-- Data for Name: Medicine; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Medicine" (id, name, category, description, price, stock, "expiryDate", "isActive", "createdAt", "updatedAt") FROM stdin;
3d25e8f5-5402-44c1-a331-b76ad37beb71	Paracetamol 500mg	Analgesic	Paracetamol 500mg (demo)	25.00	200	2028-01-12	t	2026-12-08 13:15:51.717	2026-12-08 13:15:51.717
ebe2c324-660c-4899-8024-e71d1ab2b417	Amoxicillin 500mg	Antibiotic	Amoxicillin 500mg (demo)	85.00	120	2027-10-04	t	2026-12-08 13:15:52.167	2026-12-08 13:15:52.167
43eed88b-c853-43f4-b233-a841a698dbff	Atorvastatin 10mg	Cardiac	Atorvastatin 10mg (demo)	110.00	80	2028-04-21	t	2026-12-08 13:15:52.639	2026-12-08 13:15:52.639
d8c21ba0-9109-473b-adfb-32bba936c417	Aspirin 75mg	Cardiac	Aspirin 75mg (demo)	30.00	150	2028-03-02	t	2026-12-08 13:15:53.069	2026-12-08 13:15:53.069
65b16496-35d3-4554-aa07-5285b815395b	Metformin 500mg	Diabetes	Metformin 500mg (demo)	45.00	90	2027-12-23	t	2026-12-08 13:15:53.401	2026-12-08 13:15:53.401
bbf8c7e1-c4d7-4336-89cb-c50ce1c58afa	Cetirizine 10mg	Antihistamine	Cetirizine 10mg (demo)	20.00	300	2028-07-30	t	2026-12-08 13:15:53.969	2026-12-08 13:15:53.969
d1804fb2-d612-4950-b78b-a44cd88e58aa	Omeprazole 20mg	Gastro	Omeprazole 20mg (demo)	60.00	110	2027-11-23	t	2026-12-08 13:15:54.281	2026-12-08 13:15:54.281
f524dd2a-7136-4661-bdec-71d66e59913f	Amlodipine 5mg	Cardiac	Amlodipine 5mg (demo)	55.00	7	2028-02-01	t	2026-12-08 13:15:54.59	2026-12-08 13:15:54.59
ef83d185-f005-42c6-8bf3-39ec43af2a24	Azithromycin 500mg	Antibiotic	Azithromycin 500mg (demo)	120.00	5	2027-09-14	t	2026-12-08 13:15:54.903	2026-12-08 13:15:54.903
5621db72-a416-4df0-ac84-1832547b1157	Ibuprofen 400mg	Analgesic	Ibuprofen 400mg (demo)	35.00	140	2027-11-03	t	2026-12-08 13:15:55.242	2026-12-08 13:15:55.242
b0074ea3-2cb5-4605-b30d-1e7c4ce17396	Vitamin D3 60K	Supplement	Vitamin D3 60K (demo)	70.00	95	2028-04-01	t	2026-12-08 13:15:55.418	2026-12-08 13:15:55.418
875d6399-ef3f-4998-b63e-a3932db69526	Pantoprazole 40mg	Gastro	Pantoprazole 40mg (demo)	75.00	100	2027-12-03	t	2026-12-08 13:15:55.595	2026-12-08 13:15:55.595
c71f60cd-3559-4549-9931-56df5db927d8	Losartan 50mg	Cardiac	Losartan 50mg (demo)	65.00	0	2028-01-12	t	2026-12-08 13:15:55.772	2026-12-08 13:15:55.772
fab62f01-ccc4-4e1e-9dc6-3b2337607723	Cough Syrup 100ml	Respiratory	Cough Syrup 100ml (demo)	90.00	60	2027-08-15	t	2026-12-08 13:15:55.949	2026-12-08 13:15:55.949
90b32d8c-6e81-4f82-959d-00d50874314b	Old Batch Antacid	Gastro	Old Batch Antacid (demo)	40.00	25	2026-11-08	t	2026-12-08 13:15:56.126	2026-12-08 13:15:56.126
\.


--
-- Data for Name: Order; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Order" (id, "patientId", "prescriptionId", "totalAmount", status, "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: OrderItem; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."OrderItem" (id, "orderId", "medicineId", quantity, price) FROM stdin;
\.


--
-- Data for Name: Patient; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Patient" (id, "userId", age, gender, "bloodGroup", address, allergies, "emergencyContact") FROM stdin;
abeb13b1-1c29-4a5a-b89a-346a602d21b8	52806ab9-f4ef-4c20-ae72-9d6f8cd0bcdb	30	Female	B+	\N	\N	\N
800ac66b-dd54-4e61-b548-ae9c87d22510	9e973dc0-5415-45aa-978d-e0b6d55ca6f9	30	Female	B+	\N	\N	\N
6e37b1b1-eae8-4dd3-a055-d17fbd0b5638	86ec676f-a1eb-45b4-bef5-4e7180c267a4	30	Female	B+	\N	\N	\N
c2650abf-c8a5-40ab-aed8-07fe27f385e3	d9754cff-7a18-4e1c-8acc-f53fc39ff195	30	Female	B+	\N	\N	\N
02c47bee-30ec-4a5d-9e29-f96b4c7a04bb	1cf07c04-5507-4397-945c-12ddbf4b6e09	30	Female	B+	\N	\N	\N
\.


--
-- Data for Name: Prescription; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Prescription" (id, "appointmentId", "doctorId", "patientId", notes, advice, "createdAt") FROM stdin;
5cc60f5f-9dbf-44e2-8fe5-bcc77fbf4171	87d9f636-3ce6-4f3e-98db-d00db0392077	df5505c9-0e30-4863-b0e3-aeaf6e8ae113	abeb13b1-1c29-4a5a-b89a-346a602d21b8	Demo prescription	Rest, stay hydrated, follow up in 2 weeks.	2026-12-08 13:16:06.691
b99dc9a0-e11e-4d1e-b52a-564598179761	5efe596c-a41d-4218-a985-70eb2234c363	f27aefde-7417-4917-9179-108a218f513a	800ac66b-dd54-4e61-b548-ae9c87d22510	Demo prescription	Rest, stay hydrated, follow up in 2 weeks.	2026-12-08 13:16:07.495
2c0cf095-0765-41e6-9b1d-f0fe794a0ed0	895b002d-6394-44ba-bdf1-0065413fb8b9	7b58ffe9-1e44-464e-9522-4a8b09275001	6e37b1b1-eae8-4dd3-a055-d17fbd0b5638	Demo prescription	Rest, stay hydrated, follow up in 2 weeks.	2026-12-08 13:16:08.514
\.


--
-- Data for Name: PrescriptionItem; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."PrescriptionItem" (id, "prescriptionId", "medicineId", dose, frequency, duration, quantity) FROM stdin;
55b6c010-a8b7-4c85-9b1b-5c71f686c392	5cc60f5f-9dbf-44e2-8fe5-bcc77fbf4171	43eed88b-c853-43f4-b233-a841a698dbff	1 tablet	Twice daily	5 days	10
691c45ed-8c9b-48ed-9b31-406034b03163	5cc60f5f-9dbf-44e2-8fe5-bcc77fbf4171	bbf8c7e1-c4d7-4336-89cb-c50ce1c58afa	1 tablet	Twice daily	5 days	10
f6845427-9f1d-4c83-84c2-a516374692c7	b99dc9a0-e11e-4d1e-b52a-564598179761	bbf8c7e1-c4d7-4336-89cb-c50ce1c58afa	1 tablet	Twice daily	5 days	10
6c042804-b252-4f0b-b505-700b923e54b6	b99dc9a0-e11e-4d1e-b52a-564598179761	3d25e8f5-5402-44c1-a331-b76ad37beb71	1 tablet	Twice daily	5 days	10
b244dec9-89a0-4e6c-a592-c84c3d48647b	2c0cf095-0765-41e6-9b1d-f0fe794a0ed0	3d25e8f5-5402-44c1-a331-b76ad37beb71	1 tablet	Twice daily	5 days	10
bd7fbb02-e102-43f1-a247-badca050354b	2c0cf095-0765-41e6-9b1d-f0fe794a0ed0	b0074ea3-2cb5-4605-b30d-1e7c4ce17396	1 tablet	Twice daily	5 days	10
\.


--
-- Data for Name: Review; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Review" (id, "doctorId", "patientId", rating, comment, "createdAt") FROM stdin;
fb7b3f90-30d6-46aa-ba1d-4e069cd67af4	df5505c9-0e30-4863-b0e3-aeaf6e8ae113	abeb13b1-1c29-4a5a-b89a-346a602d21b8	5	Very attentive and explained everything clearly.	2026-12-08 13:16:09.738
7c008202-cf71-4fe2-84f3-f9302dc1ef25	df5505c9-0e30-4863-b0e3-aeaf6e8ae113	800ac66b-dd54-4e61-b548-ae9c87d22510	4	Helpful consultation, short waiting time.	2026-12-08 13:16:10.599
915d16f2-bf69-4871-9288-a5591098a0da	f27aefde-7417-4917-9179-108a218f513a	800ac66b-dd54-4e61-b548-ae9c87d22510	5	Very attentive and explained everything clearly.	2026-12-08 13:16:10.867
e23abf37-a2fa-4a5e-ab0f-259fd4e621a5	f27aefde-7417-4917-9179-108a218f513a	6e37b1b1-eae8-4dd3-a055-d17fbd0b5638	4	Helpful consultation, short waiting time.	2026-12-08 13:16:11.082
42d770e1-e803-44ea-bd37-9571a7a40c7a	7b58ffe9-1e44-464e-9522-4a8b09275001	6e37b1b1-eae8-4dd3-a055-d17fbd0b5638	5	Very attentive and explained everything clearly.	2026-12-08 13:16:11.311
3025dfc3-70df-4c2e-b839-6e682b7054d3	7b58ffe9-1e44-464e-9522-4a8b09275001	c2650abf-c8a5-40ab-aed8-07fe27f385e3	4	Helpful consultation, short waiting time.	2026-12-08 13:16:11.694
3f01c3dd-f84e-4bc9-9659-1e4c18f3fa22	c8c94579-c8cb-42f2-9e2c-04c8d5f03eb7	c2650abf-c8a5-40ab-aed8-07fe27f385e3	5	Very attentive and explained everything clearly.	2026-12-08 13:16:11.874
3bbc02c5-7f0e-4e00-814b-c97ae30ae55a	c8c94579-c8cb-42f2-9e2c-04c8d5f03eb7	02c47bee-30ec-4a5d-9e29-f96b4c7a04bb	4	Helpful consultation, short waiting time.	2026-12-08 13:16:12.134
b9e2b5ac-9971-4eed-95d0-6edf3bcc9d40	5e939352-dee3-434e-8787-d81e83bd168b	02c47bee-30ec-4a5d-9e29-f96b4c7a04bb	5	Very attentive and explained everything clearly.	2026-12-08 13:16:12.305
f28ad465-0f53-4ec5-b5a1-c0438ea18480	5e939352-dee3-434e-8787-d81e83bd168b	abeb13b1-1c29-4a5a-b89a-346a602d21b8	4	Helpful consultation, short waiting time.	2026-12-08 13:16:12.507
\.


--
-- Data for Name: User; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."User" (id, name, email, "passwordHash", phone, role, "isActive", "createdAt", "updatedAt") FROM stdin;
8c5d55ea-1c2b-4aa0-bfa4-3e9fbd7ca6bb	Admin User	admin@medicare.in	$2a$10$lC3Xss1rt3Qm9/oXnQLtzOXxKdZGvbg58tcxEV9GXbFroUpWoM4dS	9800000001	ADMIN	t	2026-12-08 13:14:59.124	2026-12-08 13:14:59.124
e7b93d9d-3ec2-4069-94b9-111d8de0b90f	Pharmacist Kiran	pharma@medicare.in	$2a$10$0qxDszFQxVbrNqRvG3cgWuRnCBII05cdaqRxxniQ.2ZYvaZ.lqvD2	9800000002	PHARMACIST	t	2026-12-08 13:15:00.636	2026-12-08 13:15:00.636
d8bcd7d4-b930-4f32-a70a-f159c479fbb7	Dr. Suresh Rao	dr.rao@medicare.in	$2a$10$/PesFFaC8NGkZuUODE4I4Ojd4nF0XD73G1HwVCiyPOjhsx8obV4a6	9876500001	DOCTOR	t	2026-12-08 13:15:01.811	2026-12-08 13:15:01.811
be2d266b-5912-417a-af45-35d1b56b49e6	Dr. Anita Mehta	dr.mehta@medicare.in	$2a$10$1XGqHTW/Urn0amRZYI6.YuNnm7tX3lWQjjk8/hN5CS4R36F8772M.	9876500002	DOCTOR	t	2026-12-08 13:15:11.25	2026-12-08 13:15:11.25
e97a24b7-dea7-4bcf-8c6c-7d68eb7bd09c	Dr. Karthik Iyer	dr.iyer@medicare.in	$2a$10$rjc8LmVw0fpl8qf9f8RngO.HUz8e.Oz4Lzum7zCJ/EJYf1.NdiysO	9876500003	DOCTOR	t	2026-12-08 13:15:17.547	2026-12-08 13:15:17.547
cae2ef55-fba2-40f4-8f1d-5bbbfe475dfc	Dr. Farah Khan	dr.khan@medicare.in	$2a$10$K6u6odPetZF9VOX9v82XZu5xMhHrEqTl4C115izdmWKwhrxbmbatK	9876500004	DOCTOR	t	2026-12-08 13:15:24.504	2026-12-08 13:15:24.504
c6f06100-970b-4ee1-9bba-341091e2cde5	Dr. Harpreet Singh	dr.singh@medicare.in	$2a$10$MBYOObczRHoWQoOr4DCDz.ZqeODWwtUQhScUgONfWmFt3AVpfdgam	9876500005	DOCTOR	t	2026-12-08 13:15:32.302	2026-12-08 13:15:32.302
52806ab9-f4ef-4c20-ae72-9d6f8cd0bcdb	Priya Nair	priya@medicare.in	$2a$10$q/BAopBxpYMuSpwxDt5jIeIUsL7kZxk1v43awCfDEOSCbEOs/cyxy	9811100001	PATIENT	t	2026-12-08 13:15:39.38	2026-12-08 13:15:39.38
9e973dc0-5415-45aa-978d-e0b6d55ca6f9	Arjun Verma	arjun@medicare.in	$2a$10$0ziMpxCP1TBWkGYHV5DLOesMUpIsL1bmBmUBrSr9.IEV6A8imGsYK	9811100002	PATIENT	t	2026-12-08 13:15:41.897	2026-12-08 13:15:41.897
86ec676f-a1eb-45b4-bef5-4e7180c267a4	Sneha Patil	sneha@medicare.in	$2a$10$UfWwjL5JLfbtEqyiudFMFeZ6FEPi5.p6U.iojp93zVGFl.OvAuccG	9811100003	PATIENT	t	2026-12-08 13:15:43.961	2026-12-08 13:15:43.961
d9754cff-7a18-4e1c-8acc-f53fc39ff195	Rohit Gupta	rohit@medicare.in	$2a$10$2JW6zZa0XkkLU7bZyjymPO279xynTRiHYLY2./24oQV.sMGgGg4rK	9811100004	PATIENT	t	2026-12-08 13:15:46.308	2026-12-08 13:15:46.308
1cf07c04-5507-4397-945c-12ddbf4b6e09	Meena Reddy	meena@medicare.in	$2a$10$Ldl73Y3UajG/5NDOvw4vEOBdn0MA6bspsdEziVPVkbw8sp3wXEEJK	9811100005	PATIENT	t	2026-12-08 13:15:48.499	2026-12-08 13:15:48.499
a968878b-210d-4c52-9693-902fe85f3d2e	Dr. Kavya Shah	dr.shah@medicare.in	$2a$10$Sko.P/rOimeLTgWP1Fa7YOSrK.B1tMeJA1cG/sFvUyE8VW98V0pfS	9876500006	DOCTOR	t	2026-12-09 05:55:44.327	2026-12-09 05:55:44.327
\.


--
-- Name: Appointment Appointment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Appointment"
    ADD CONSTRAINT "Appointment_pkey" PRIMARY KEY (id);


--
-- Name: DoctorAvailability DoctorAvailability_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."DoctorAvailability"
    ADD CONSTRAINT "DoctorAvailability_pkey" PRIMARY KEY (id);


--
-- Name: Doctor Doctor_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Doctor"
    ADD CONSTRAINT "Doctor_pkey" PRIMARY KEY (id);


--
-- Name: LabBooking LabBooking_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."LabBooking"
    ADD CONSTRAINT "LabBooking_pkey" PRIMARY KEY (id);


--
-- Name: LabTest LabTest_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."LabTest"
    ADD CONSTRAINT "LabTest_pkey" PRIMARY KEY (id);


--
-- Name: Medicine Medicine_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Medicine"
    ADD CONSTRAINT "Medicine_pkey" PRIMARY KEY (id);


--
-- Name: OrderItem OrderItem_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."OrderItem"
    ADD CONSTRAINT "OrderItem_pkey" PRIMARY KEY (id);


--
-- Name: Order Order_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Order"
    ADD CONSTRAINT "Order_pkey" PRIMARY KEY (id);


--
-- Name: Patient Patient_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Patient"
    ADD CONSTRAINT "Patient_pkey" PRIMARY KEY (id);


--
-- Name: PrescriptionItem PrescriptionItem_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PrescriptionItem"
    ADD CONSTRAINT "PrescriptionItem_pkey" PRIMARY KEY (id);


--
-- Name: Prescription Prescription_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Prescription"
    ADD CONSTRAINT "Prescription_pkey" PRIMARY KEY (id);


--
-- Name: Review Review_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Review"
    ADD CONSTRAINT "Review_pkey" PRIMARY KEY (id);


--
-- Name: User User_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_pkey" PRIMARY KEY (id);


--
-- Name: Appointment_doctorId_appointmentDate_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Appointment_doctorId_appointmentDate_idx" ON public."Appointment" USING btree ("doctorId", "appointmentDate");


--
-- Name: Appointment_patientId_appointmentDate_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Appointment_patientId_appointmentDate_idx" ON public."Appointment" USING btree ("patientId", "appointmentDate");


--
-- Name: DoctorAvailability_doctorId_dayOfWeek_startTime_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "DoctorAvailability_doctorId_dayOfWeek_startTime_key" ON public."DoctorAvailability" USING btree ("doctorId", "dayOfWeek", "startTime");


--
-- Name: Doctor_specialization_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Doctor_specialization_idx" ON public."Doctor" USING btree (specialization);


--
-- Name: Doctor_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Doctor_userId_key" ON public."Doctor" USING btree ("userId");


--
-- Name: LabBooking_patientId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "LabBooking_patientId_idx" ON public."LabBooking" USING btree ("patientId");


--
-- Name: LabTest_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "LabTest_name_key" ON public."LabTest" USING btree (name);


--
-- Name: Medicine_category_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Medicine_category_idx" ON public."Medicine" USING btree (category);


--
-- Name: Medicine_name_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Medicine_name_idx" ON public."Medicine" USING btree (name);


--
-- Name: Order_patientId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Order_patientId_createdAt_idx" ON public."Order" USING btree ("patientId", "createdAt");


--
-- Name: Order_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Order_status_idx" ON public."Order" USING btree (status);


--
-- Name: Patient_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Patient_userId_key" ON public."Patient" USING btree ("userId");


--
-- Name: Prescription_appointmentId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Prescription_appointmentId_key" ON public."Prescription" USING btree ("appointmentId");


--
-- Name: Review_doctorId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Review_doctorId_idx" ON public."Review" USING btree ("doctorId");


--
-- Name: User_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "User_email_key" ON public."User" USING btree (email);


--
-- Name: User_role_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "User_role_idx" ON public."User" USING btree (role);


--
-- Name: appointment_active_slot_uq; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX appointment_active_slot_uq ON public."Appointment" USING btree ("doctorId", "appointmentDate", "slotTime") WHERE (status = ANY (ARRAY['CONFIRMED'::public."AppointmentStatus", 'COMPLETED'::public."AppointmentStatus"]));


--
-- Name: Appointment Appointment_doctorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Appointment"
    ADD CONSTRAINT "Appointment_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES public."Doctor"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Appointment Appointment_patientId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Appointment"
    ADD CONSTRAINT "Appointment_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES public."Patient"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: DoctorAvailability DoctorAvailability_doctorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."DoctorAvailability"
    ADD CONSTRAINT "DoctorAvailability_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES public."Doctor"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Doctor Doctor_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Doctor"
    ADD CONSTRAINT "Doctor_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: LabBooking LabBooking_labTestId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."LabBooking"
    ADD CONSTRAINT "LabBooking_labTestId_fkey" FOREIGN KEY ("labTestId") REFERENCES public."LabTest"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: LabBooking LabBooking_patientId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."LabBooking"
    ADD CONSTRAINT "LabBooking_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES public."Patient"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: OrderItem OrderItem_medicineId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."OrderItem"
    ADD CONSTRAINT "OrderItem_medicineId_fkey" FOREIGN KEY ("medicineId") REFERENCES public."Medicine"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: OrderItem OrderItem_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."OrderItem"
    ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public."Order"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Order Order_patientId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Order"
    ADD CONSTRAINT "Order_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES public."Patient"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Order Order_prescriptionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Order"
    ADD CONSTRAINT "Order_prescriptionId_fkey" FOREIGN KEY ("prescriptionId") REFERENCES public."Prescription"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Patient Patient_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Patient"
    ADD CONSTRAINT "Patient_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: PrescriptionItem PrescriptionItem_medicineId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PrescriptionItem"
    ADD CONSTRAINT "PrescriptionItem_medicineId_fkey" FOREIGN KEY ("medicineId") REFERENCES public."Medicine"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: PrescriptionItem PrescriptionItem_prescriptionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PrescriptionItem"
    ADD CONSTRAINT "PrescriptionItem_prescriptionId_fkey" FOREIGN KEY ("prescriptionId") REFERENCES public."Prescription"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Prescription Prescription_appointmentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Prescription"
    ADD CONSTRAINT "Prescription_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES public."Appointment"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Prescription Prescription_doctorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Prescription"
    ADD CONSTRAINT "Prescription_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES public."Doctor"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Prescription Prescription_patientId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Prescription"
    ADD CONSTRAINT "Prescription_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES public."Patient"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Review Review_doctorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Review"
    ADD CONSTRAINT "Review_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES public."Doctor"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Review Review_patientId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Review"
    ADD CONSTRAINT "Review_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES public."Patient"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict oUgjFygjVZUj0VtjepxIUfRIuLMlBqKW5bfy8Xb436owUq1UMhRslErnbaf8a3p

