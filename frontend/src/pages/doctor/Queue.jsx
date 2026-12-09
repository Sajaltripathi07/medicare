import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import api, { errMsg } from '../../api/client.js';
import { Spinner, EmptyState, ErrorState, StatusBadge, useToast } from '../../components/common/UI.jsx';

export default function Queue() {
  const toast = useToast(); const [tab, setTab] = useState('today'); const [tests, setTests] = useState([]); const [lab, setLab] = useState(null); const [rows, setRows] = useState(null); const [err, setErr] = useState('');
  const load = useCallback(() => { setErr(''); api.get('/appointments', { params: { when: { today: 'today', upcoming: 'future', past: 'past' }[tab], pageSize: 100 } }).then((r) => setRows(r.data.data)).catch((e) => setErr(errMsg(e))); }, [tab]);
  useEffect(load, [load]);
  useEffect(() => { api.get('/lab-tests').then((r) => setTests(r.data.data)).catch(() => {}); }, []);
  const orderLab = async () => { try { await api.post('/lab-bookings/order', { appointmentId: lab.id, labTestId: lab.testId, bookingDate: lab.date }); toast('Lab test ordered'); setLab(null); } catch (e) { toast(errMsg(e), 'error'); } };
  const mark = async (id, status) => {
    if (!window.confirm(`Mark as ${status.replace('_', ' ').toLowerCase()}?`)) return;
    try { await api.patch(`/appointments/${id}/status`, { status }); toast('Updated'); load(); } catch (e) { toast(errMsg(e), 'error'); }
  };
  if (err) return <ErrorState text={err} onRetry={load} />;
  if (!rows) return <Spinner />;
  const view = rows; // filtered and ordered by the server

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-xl font-semibold text-navy-900">Appointments</h1>
        <div className="flex gap-2">{['today', 'upcoming', 'past'].map((t) => <button key={t} className={tab === t ? 'btn-primary' : 'btn-outline'} onClick={() => { setRows(null); setTab(t); }}>{t}</button>)}</div></div>
      {view.length === 0 ? <EmptyState text="No appointments" /> : view.map((a) => (
        <div key={a.id} className="card flex flex-wrap items-center justify-between gap-2">
          <div><div className="font-medium">{a.slotTime} · {a.patient.user.name}</div>
            <div className="text-sm text-slate-500">{format(new Date(a.appointmentDate), 'dd MMM')} · {a.patient.user.phone} · {a.reason || 'No reason given'}</div></div>
          <div className="flex items-center gap-2"><StatusBadge status={a.status} />
            {a.status === 'CONFIRMED' && <><button className="btn-primary" onClick={() => mark(a.id, 'COMPLETED')}>Complete</button><button className="btn-outline" onClick={() => mark(a.id, 'NO_SHOW')}>No-show</button></>}
            {a.status === 'COMPLETED' && (a.prescription ? <Link className="btn-outline" to={`/prescriptions/${a.prescription.id}`}>View Rx</Link> : <Link className="btn-primary" to={`/prescribe/${a.id}`}>Prescribe</Link>)}
            {(a.status === 'CONFIRMED' || a.status === 'COMPLETED') && <button className="btn-outline" onClick={() => setLab(lab?.id === a.id ? null : { id: a.id, testId: '', date: '' })}>Order lab</button>}</div>
          {lab?.id === a.id && <div className="flex w-full flex-wrap items-center gap-2 border-t pt-2">
            <select className="input w-48" value={lab.testId} onChange={(e) => setLab({ ...lab, testId: e.target.value })}><option value="">Select test</option>{tests.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
            <input className="input w-44" type="date" min={new Date().toISOString().slice(0, 10)} value={lab.date} onChange={(e) => setLab({ ...lab, date: e.target.value })} />
            <button className="btn-primary" disabled={!lab.testId || !lab.date} onClick={orderLab}>Order</button></div>}
        </div>))}
    </div>);
}
