import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import api, { errMsg } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { downloadCsv } from '../../utils/csv.js';
import { KPI, Spinner, ErrorState } from '../../components/common/UI.jsx';

const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
const KPIS = {
  PATIENT: (d) => [['Upcoming appointments', d.upcomingCount], ['Active prescriptions', d.activePrescriptions], ['Lab reports ready', d.labReportsReady], ['Medicine spend (month)', inr(d.medicineSpendThisMonth)]],
  DOCTOR: (d) => [["Today's appointments", d.todaysAppointments], ['Upcoming', d.upcomingAppointments], ['Completed', d.completedAppointments], ['Patients', d.patientCount]],
  PHARMACIST: (d) => [['Medicines', d.totalMedicines], ['Low stock', d.lowStock], ['Expired', d.expired], ['Pending orders', d.pendingOrders]],
  ADMIN: (d) => [['Patients', d.totalPatients], ['Doctors', d.totalDoctors], ["Today's appointments", d.todaysAppointments], ['Revenue', inr(d.revenue)]],
};
const PIE = ['#0b2a5b', '#0d9488', '#38bdf8', '#f59e0b', '#a78bfa'];
export default function Dashboard() {
  const { user } = useAuth(); const [d, setD] = useState(null); const [err, setErr] = useState('');
  const load = () => { setErr(''); api.get('/dashboard').then((r) => setD(r.data.data)).catch((e) => setErr(errMsg(e))); };
  useEffect(load, []);
  if (err) return <ErrorState text={err} onRetry={load} />;
  if (!d) return <Spinner />;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-xl font-semibold text-navy-900">Welcome, {user.name}</h1>
        {user.role === 'ADMIN' && <button className="btn-outline" onClick={() => downloadCsv('admin-report.csv', d.appointmentsLast7Days.map((x, i) => ({ date: x.date, appointments: x.count, revenue: d.revenueLast7Days[i].amount })))}>Export report</button>}</div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{KPIS[user.role](d).map(([l, v]) => <KPI key={l} label={l} value={v} />)}</div>
      {user.role === 'PATIENT' && (<>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card space-y-2"><h2 className="font-medium">Next appointment</h2>
            {d.nextAppointment ? <><p className="text-sm">{d.nextAppointment.doctor.user.name} · {d.nextAppointment.appointmentDate.slice(0, 10)} at {d.nextAppointment.slotTime}</p>
              <div className="flex gap-2"><Link className="btn-primary" to="/appointments">View / Reschedule / Cancel</Link></div></> : <p className="text-sm text-slate-500">None scheduled.</p>}</div>
          <div className="card"><h2 className="mb-2 font-medium">Quick actions</h2><div className="grid grid-cols-2 gap-2">
            <Link className="btn-primary" to="/doctors">Book Appointment</Link><Link className="btn-outline" to="/medicines">Order Medicine</Link>
            <Link className="btn-outline" to="/labs">Book Lab Test</Link><Link className="btn-outline" to="/prescriptions">View Prescriptions</Link></div></div>
        </div>
        <div className="card"><h2 className="mb-2 font-medium">Recent visits</h2>
          {d.recentVisits.length === 0 ? <p className="text-sm text-slate-500">No visits yet.</p> : <table className="w-full text-left text-sm"><thead><tr className="text-slate-500"><th>Date</th><th>Doctor</th><th>Reason</th><th>Status</th></tr></thead>
            <tbody>{d.recentVisits.map((v) => <tr key={v.id} className="border-t"><td className="py-1">{v.appointmentDate.slice(0, 10)}</td><td>{v.doctor.user.name}</td><td>{(v.reason || '').replace('[seed] ', '')}</td><td>{v.status}</td></tr>)}</tbody></table>}</div>
      </>)}
      {user.role === 'ADMIN' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card h-64"><h2 className="mb-2 font-medium">Appointments, last 7 days</h2><ResponsiveContainer><BarChart data={d.appointmentsLast7Days}><XAxis dataKey="date" tickFormatter={(s) => s.slice(5)} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#0b2a5b" /></BarChart></ResponsiveContainer></div>
          <div className="card h-64"><h2 className="mb-2 font-medium">Patients by specialization</h2><ResponsiveContainer><PieChart><Pie data={d.patientsBySpecialization} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80}>{d.patientsBySpecialization.map((_, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
          <div className="card h-64 md:col-span-2"><h2 className="mb-2 font-medium">Revenue, last 7 days (₹)</h2><ResponsiveContainer><LineChart data={d.revenueLast7Days}><XAxis dataKey="date" tickFormatter={(s) => s.slice(5)} /><YAxis /><Tooltip /><Line type="monotone" dataKey="amount" stroke="#0d9488" strokeWidth={2} /></LineChart></ResponsiveContainer></div>
        </div>)}
      {user.role === 'ADMIN' && (
        <div className="grid gap-4 md:grid-cols-2">
          <ListCard title="Latest appointments" rows={d.latestAppointments.map((a) => `${a.patient.user.name} → ${a.doctor.user.name} · ${a.appointmentDate.slice(0, 10)} ${a.slotTime} · ${a.status}`)} />
          <ListCard title="Low-stock medicines" rows={d.lowStockMedicines.map((m) => `${m.name} — ${m.stock} left`)} />
          <ListCard title="Recent registrations" rows={d.recentRegistrations.map((u) => `${u.name} (${u.role.toLowerCase()})`)} />
          <ListCard title="Recent orders" rows={d.recentOrders.map((o) => `${inr(o.totalAmount)} · ${o.status}`)} />
        </div>)}
      {user.role === 'PHARMACIST' && <div className="flex gap-2"><Link className="btn-primary" to="/inventory">Manage inventory</Link><Link className="btn-outline" to="/orders">View orders</Link></div>}
      {user.role === 'DOCTOR' && <Link className="btn-primary" to="/queue">Open today's queue</Link>}
    </div>);
}
const ListCard = ({ title, rows }) => (<div className="card"><h2 className="mb-2 font-medium">{title}</h2>{rows.length === 0 ? <p className="text-sm text-slate-500">Nothing yet</p> : rows.map((r, i) => <p key={i} className="border-t py-1 text-sm">{r}</p>)}</div>);
