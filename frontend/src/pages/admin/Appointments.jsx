import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import api, { errMsg } from '../../api/client.js';
import { downloadCsv } from '../../utils/csv.js';
import { Spinner, EmptyState, ErrorState, StatusBadge, Pagination } from '../../components/common/UI.jsx';

export default function AdminAppointments() {
  const [f, setF] = useState({ q: '', doctor: '', status: '', date: '' }); const [page, setPage] = useState(1);
  const [rows, setRows] = useState(null); const [meta, setMeta] = useState(null); const [err, setErr] = useState('');
  useEffect(() => {
    setRows(null); setErr('');
    const t = setTimeout(() => api.get('/appointments', { params: { ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)), page } }).then((r) => { setRows(r.data.data); setMeta(r.data.meta); }).catch((e) => setErr(errMsg(e))), 300);
    return () => clearTimeout(t);
  }, [f, page]);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(1); };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-xl font-semibold text-navy-900">All appointments</h1>
        <button className="btn-outline" onClick={() => rows && downloadCsv('appointments.csv', rows.map((a) => ({ date: a.appointmentDate.slice(0, 10), time: a.slotTime, doctor: a.doctor.user.name, patient: a.patient.user.name, status: a.status, reason: a.reason })))}>Export this page (CSV)</button></div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4"><input className="input" placeholder="Patient name" value={f.q} onChange={set('q')} /><input className="input" placeholder="Doctor name" value={f.doctor} onChange={set('doctor')} />
        <input className="input" type="date" value={f.date} onChange={set('date')} />
        <select className="input" value={f.status} onChange={set('status')}><option value="">Any status</option>{['CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'].map((s) => <option key={s}>{s}</option>)}</select></div>
      {err ? <ErrorState text={err} /> : !rows ? <Spinner /> : rows.length === 0 ? <EmptyState text="No appointments match" /> : <>
        {rows.map((a) => (<div key={a.id} className="card flex items-center justify-between gap-2"><div><div className="font-medium">{a.patient.user.name} → {a.doctor.user.name}</div>
          <div className="text-sm text-slate-500">{format(new Date(a.appointmentDate), 'dd MMM yyyy')} · {a.slotTime}{a.reason ? ` · ${a.reason}` : ''}</div></div><StatusBadge status={a.status} /></div>))}
        {meta && <Pagination page={meta.page} total={meta.total} pageSize={meta.pageSize} onChange={setPage} />}</>}
    </div>);
}
