import { useEffect, useState } from 'react';
import api, { errMsg } from '../../api/client.js';
import { Spinner, useToast } from '../../components/common/UI.jsx';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export default function DoctorEditor({ doctorId, onClose }) {
  const toast = useToast(); const [doc, setDoc] = useState(null); const [rows, setRows] = useState(null);
  useEffect(() => {
    api.get(`/doctors/${doctorId}`).then((r) => {
      const d = r.data.data; setDoc({ specialization: d.specialization, consultationFee: Number(d.consultationFee), isAvailable: d.isAvailable });
      setRows(DAYS.map((_, i) => { const a = d.availability.find((x) => x.dayOfWeek === i); return { on: !!a, start: a?.startTime || '10:00', end: a?.endTime || '17:00', mins: a?.slotDurationMinutes || 30 }; }));
    }).catch((e) => toast(errMsg(e), 'error'));
  }, [doctorId]);
  if (!rows) return <Spinner />;
  const upd = (i, k, v) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const save = async () => {
    try {
      await api.patch(`/admin/doctors/${doctorId}`, { specialization: doc.specialization, consultationFee: Number(doc.consultationFee), isAvailable: doc.isAvailable });
      await api.put(`/doctor-availability/${doctorId}`, rows.flatMap((r, i) => (r.on ? [{ dayOfWeek: i, startTime: r.start, endTime: r.end, slotDurationMinutes: Number(r.mins) }] : [])));
      toast('Doctor updated'); onClose();
    } catch (e) { toast(errMsg(e), 'error'); }
  };
  return (
    <div className="card w-full space-y-3 border-brand-500">
      <div className="grid gap-2 md:grid-cols-3">
        <input className="input" value={doc.specialization} onChange={(e) => setDoc({ ...doc, specialization: e.target.value })} />
        <input className="input" type="number" min="1" value={doc.consultationFee} onChange={(e) => setDoc({ ...doc, consultationFee: e.target.value })} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={doc.isAvailable} onChange={(e) => setDoc({ ...doc, isAvailable: e.target.checked })} />Accepting appointments</label></div>
      {rows.map((r, i) => (<div key={i} className="flex flex-wrap items-center gap-2 text-sm">
        <label className="flex w-16 items-center gap-1"><input type="checkbox" checked={r.on} onChange={(e) => upd(i, 'on', e.target.checked)} />{DAYS[i]}</label>
        <input className="input w-28" type="time" disabled={!r.on} value={r.start} onChange={(e) => upd(i, 'start', e.target.value)} /> –
        <input className="input w-28" type="time" disabled={!r.on} value={r.end} onChange={(e) => upd(i, 'end', e.target.value)} />
        <input className="input w-20" type="number" min="10" max="120" disabled={!r.on} value={r.mins} onChange={(e) => upd(i, 'mins', e.target.value)} /> min</div>))}
      <p className="text-xs text-slate-500">Unticked days are weekly off days.</p>
      <div className="flex gap-2"><button className="btn-primary" onClick={save}>Save</button><button className="btn-outline" onClick={onClose}>Close</button></div>
    </div>);
}
