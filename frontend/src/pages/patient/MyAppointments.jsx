import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import api, { errMsg } from '../../api/client.js';
import { Spinner, EmptyState, ErrorState, StatusBadge, Pagination, useToast } from '../../components/common/UI.jsx';

export default function MyAppointments() {
  const toast = useToast(); const [when, setWhen] = useState('upcoming'); const [rows, setRows] = useState(null); const [err, setErr] = useState(''); const [rs, setRs] = useState(null); const [rv, setRv] = useState(null); const [meta, setMeta] = useState(null); const [page, setPage] = useState(1);
  const load = useCallback(() => { setRows(null); setErr(''); api.get('/appointments', { params: { when, page } }).then((r) => { setRows(r.data.data); setMeta(r.data.meta); }).catch((e) => setErr(errMsg(e))); }, [when, page]);
  useEffect(load, [load]);
  const cancel = async (id) => {
    if (!window.confirm('Cancel this appointment?')) return;
    try { await api.patch(`/appointments/${id}/cancel`); toast('Appointment cancelled'); load(); } catch (e) { toast(errMsg(e), 'error'); }
  };
  const pickDate = async (a, date) => {
    setRs({ id: a.id, doctorId: a.doctorId, date, slots: null, slot: '' }); if (!date) return;
    try { const r = await api.get(`/doctors/${a.doctorId}/slots`, { params: { date } }); setRs({ id: a.id, doctorId: a.doctorId, date, slots: r.data.data, slot: '' }); } catch (e) { toast(errMsg(e), 'error'); }
  };
  const confirmRs = async () => {
    try { await api.patch(`/appointments/${rs.id}/reschedule`, { date: rs.date, slotTime: rs.slot }); toast('Appointment rescheduled'); setRs(null); load(); } catch (e) { toast(errMsg(e), 'error'); }
  };
  const sendReview = async () => {
    try { await api.post('/reviews', { doctorId: rv.doctorId, rating: Number(rv.rating), comment: rv.comment || undefined }); toast('Thanks for your review'); setRv(null); } catch (e) { toast(errMsg(e), 'error'); }
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-xl font-semibold text-navy-900">My appointments</h1>
        <div className="flex gap-2">{['upcoming', 'past'].map((w) => <button key={w} className={when === w ? 'btn-primary' : 'btn-outline'} onClick={() => { setWhen(w); setPage(1); }}>{w}</button>)}</div></div>
      {err ? <ErrorState text={err} onRetry={load} /> : !rows ? <Spinner /> : rows.length === 0 ? <EmptyState text="No appointments" /> :
        rows.map((a) => (
          <div key={a.id} className="card flex flex-wrap items-center justify-between gap-2">
            <div><div className="font-medium">{a.doctor.user.name}</div><div className="text-sm text-slate-500">{format(new Date(a.appointmentDate), 'dd MMM yyyy')} · {a.slotTime}</div></div>
            <div className="flex items-center gap-2"><StatusBadge status={a.status} />{a.status === 'CONFIRMED' && <><button className="btn-outline" onClick={() => setRs(rs?.id === a.id ? null : { id: a.id, doctorId: a.doctorId, date: '', slots: null, slot: '' })}>Reschedule</button><button className="btn-danger" onClick={() => cancel(a.id)}>Cancel</button></>}
              {a.status === 'COMPLETED' && <button className="btn-outline" onClick={() => setRv({ id: a.id, doctorId: a.doctorId, rating: 5, comment: '' })}>Review</button>}
              {a.prescription && <Link className="btn-outline" to={`/prescriptions/${a.prescription.id}`}>Prescription</Link>}</div>
            {rv?.id === a.id && <div className="flex w-full flex-wrap items-center gap-2 border-t pt-2">
              <select className="input w-28" value={rv.rating} onChange={(e) => setRv({ ...rv, rating: e.target.value })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}</select>
              <input className="input flex-1" maxLength={1000} placeholder="Comment (optional)" value={rv.comment} onChange={(e) => setRv({ ...rv, comment: e.target.value })} />
              <button className="btn-primary" onClick={sendReview}>Submit</button></div>}
            {rs?.id === a.id && <div className="w-full space-y-2 border-t pt-2"><input className="input max-w-xs" type="date" min={new Date().toISOString().slice(0, 10)} value={rs.date} onChange={(e) => pickDate(a, e.target.value)} />
              {rs.slots && (rs.slots.length === 0 ? <p className="text-sm text-amber-700">No slots on this date.</p> : <div className="flex flex-wrap gap-2">{rs.slots.map((t) => <button key={t} className={rs.slot === t ? 'btn-primary' : 'btn-outline'} onClick={() => setRs({ ...rs, slot: t })}>{t}</button>)}</div>)}
              {rs.slot && <button className="btn-primary" onClick={confirmRs}>Confirm {rs.slot}</button>}</div>}
          </div>))}
      {meta && meta.total > meta.pageSize && <Pagination page={meta.page} total={meta.total} pageSize={meta.pageSize} onChange={setPage} />}
    </div>);
}
