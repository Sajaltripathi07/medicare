import { useEffect, useState, useCallback } from 'react';
import { format } from 'date-fns';
import api, { errMsg } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Spinner, EmptyState, ErrorState, StatusBadge, useToast } from '../../components/common/UI.jsx';

const NEXT = { BOOKED: 'SAMPLE_COLLECTED', SAMPLE_COLLECTED: 'REPORT_READY' };
export default function Labs() {
  const { user } = useAuth(); const toast = useToast();
  const [tests, setTests] = useState([]); const [rows, setRows] = useState(null); const [err, setErr] = useState(''); const [date, setDate] = useState(''); const [urls, setUrls] = useState({});
  const load = useCallback(() => { api.get('/lab-bookings').then((r) => setRows(r.data.data)).catch((e) => setErr(errMsg(e))); }, []);
  useEffect(() => { load(); if (user.role === 'PATIENT') api.get('/lab-tests').then((r) => setTests(r.data.data)); }, [load, user.role]);
  const download = async (b) => {
    try { const r = await api.get(`/lab-bookings/${b.id}/report`, { responseType: 'blob' }); const a = document.createElement('a'); a.href = URL.createObjectURL(r.data); a.download = `${b.labTest.name}-report.pdf`; a.click(); URL.revokeObjectURL(a.href); }
    catch (e) { toast(errMsg(e), 'error'); }
  };
  const book = async (t) => { try { await api.post('/lab-bookings', { labTestId: t.id, bookingDate: date }); toast(`${t.name} booked`); load(); } catch (e) { toast(errMsg(e), 'error'); } };
  const advance = async (b) => {
    const body = { status: NEXT[b.status] }; if (urls[b.id]) body.reportUrl = urls[b.id];
    try { await api.patch(`/lab-bookings/${b.id}`, body); toast('Status updated'); load(); } catch (e) { toast(errMsg(e), 'error'); }
  };
  if (err) return <ErrorState text={err} onRetry={load} />;
  return (
    <div className="space-y-4"><h1 className="text-xl font-semibold text-navy-900">Lab tests</h1>
      {user.role === 'PATIENT' && <div className="card space-y-2"><div className="flex items-center gap-2 text-sm">Preferred date <input className="input max-w-xs" type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="grid gap-2 md:grid-cols-2">{tests.map((t) => (<div key={t.id} className="flex items-center justify-between rounded border p-2 text-sm"><div><b>{t.name}</b><div className="text-slate-500">₹{Number(t.price)} · {t.turnaroundHours}h</div></div>
          <button className="btn-primary" disabled={!date} onClick={() => book(t)}>Book</button></div>))}</div></div>}
      {!rows ? <Spinner /> : rows.length === 0 ? <EmptyState text="No lab bookings" /> : rows.map((b) => (
        <div key={b.id} className="card flex flex-wrap items-center justify-between gap-2"><div><div className="font-medium">{b.labTest.name}{user.role !== 'PATIENT' && ` · ${b.patient.user.name}`}</div>
          <div className="text-sm text-slate-500">{format(new Date(b.bookingDate), 'dd MMM yyyy')}</div></div>
          <div className="flex items-center gap-2"><StatusBadge status={b.status} />
            {b.status === 'REPORT_READY' && <button className="btn-outline" onClick={() => download(b)}>Download report</button>}
            {user.role === 'ADMIN' && NEXT[b.status] && <>{b.status === 'SAMPLE_COLLECTED' && <input className="input w-40" placeholder="Report URL" value={urls[b.id] || ''} onChange={(e) => setUrls({ ...urls, [b.id]: e.target.value })} />}
              <button className="btn-primary" onClick={() => advance(b)}>→ {NEXT[b.status].replace('_', ' ').toLowerCase()}</button></>}</div></div>))}
    </div>);
}
