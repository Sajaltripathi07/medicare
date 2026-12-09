import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { format } from 'date-fns';
import api, { errMsg } from '../../api/client.js';
import { Spinner, ErrorState, useToast } from '../../components/common/UI.jsx';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export default function DoctorProfile() {
  const { id } = useParams(); const toast = useToast();
  const [doc, setDoc] = useState(null); const [err, setErr] = useState('');
  const [date, setDate] = useState(''); const [slots, setSlots] = useState(null);
  const [slot, setSlot] = useState(''); const [reason, setReason] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(null);
  useEffect(() => { api.get(`/doctors/${id}`).then((r) => setDoc(r.data.data)).catch((e) => setErr(errMsg(e))); }, [id]);
  const pick = async (d) => {
    setDate(d); setSlot(''); setSlots(null); if (!d) return;
    try { setSlots((await api.get(`/doctors/${id}/slots`, { params: { date: d } })).data.data); } catch (e) { toast(errMsg(e), 'error'); }
  };
  const book = async () => {
    setBusy(true);
    try { setDone((await api.post('/appointments', { doctorId: id, date, slotTime: slot, reason: reason || undefined })).data.data); }
    catch (e) { toast(errMsg(e), 'error'); if (e.response?.status === 409) pick(date); } // refresh slots after a conflict
    finally { setBusy(false); }
  };
  if (err) return <ErrorState text={err} />;
  if (!doc) return <Spinner />;
  const offDays = DAYS.filter((_, i) => !doc.availability.some((a) => a.dayOfWeek === i));
  if (done) return (
    <div className="card space-y-2 text-center"><h1 className="text-xl font-semibold text-brand-600">Appointment confirmed</h1>
      <p className="text-sm">Appointment ID: <code>{done.id}</code></p><p className="text-sm">{doc.user.name} · {format(new Date(date), 'dd MMM yyyy')} at {done.slotTime}</p>
      <Link className="btn-primary" to="/appointments">View my appointments</Link></div>);
  return (
    <div className="space-y-4">
      <div className="card space-y-1"><h1 className="text-xl font-semibold text-navy-900">{doc.user.name}</h1>
        <p className="text-brand-600">{doc.specialization} · {doc.qualifications}</p><p className="text-sm">{doc.experienceYears} years · ₹{Number(doc.consultationFee)} · ★ {Number(doc.rating).toFixed(1)}</p>
        <p className="text-sm text-slate-600">{doc.bio}</p><p className="text-xs text-slate-500">Timings: {doc.timings} · Off: {offDays.join(', ') || 'none'}</p></div>
      <div className="card space-y-3"><h2 className="font-medium">Book an appointment</h2>
        <input className="input max-w-xs" type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => pick(e.target.value)} />
        {date && !slots && <Spinner />}
        {slots && (slots.length === 0 ? <p className="text-sm text-amber-700">No slots available on this date (doctor may be off).</p> :
          <div className="flex flex-wrap gap-2">{slots.map((s) => <button key={s} onClick={() => setSlot(s)} className={slot === s ? 'btn-primary' : 'btn-outline'}>{s}</button>)}</div>)}
        {slot && <><textarea className="input" rows="2" maxLength="500" placeholder="Reason / symptoms" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button className="btn-primary" disabled={busy} onClick={book}>{busy ? 'Booking…' : `Confirm ${slot}`}</button></>}
      </div>
      <div className="card"><h2 className="mb-2 font-medium">Reviews</h2>
        {doc.reviews.length === 0 ? <p className="text-sm text-slate-500">No reviews yet.</p> : doc.reviews.map((r) => <p key={r.id} className="border-t py-2 text-sm">★ {r.rating} — {r.comment} <em className="text-xs text-slate-500">({r.patient.user.name})</em></p>)}</div>
    </div>);
}
